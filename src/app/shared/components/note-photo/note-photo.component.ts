import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { CameraService } from '../../../device/camera.service';
import type { Note } from '../../../domain/models/note';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';

@Component({
  selector: 'app-note-photo',
  template: `
    @if (url(); as src) {
      <img class="note-photo" [src]="src" [alt]="'Foto de la nota ' + note().title" />
    } @else if (failed()) {
      <p class="photo-error">No se pudo cargar la foto.</p>
    }
  `,
  styles: `
    .note-photo {
      display: block;
      width: 100%;
      max-height: 360px;
      object-fit: cover;
      border-radius: 12px;
    }
    .photo-error {
      margin: 0;
      font-size: 0.875rem;
      color: var(--ion-color-medium);
    }
  `,
})
export class NotePhotoComponent {
  private readonly camera = inject(CameraService);
  private readonly getPhotoUrl = inject(GetPhotoUrlUseCase);

  readonly note = input.required<Note>();

  protected readonly url = signal<string | null>(null);
  protected readonly failed = signal(false);
  private readonly paths = computed(
    () => ({ local: this.note().localPhotoPath, remote: this.note().photoPath }),
    { equal: (a, b) => a.local === b.local && a.remote === b.remote },
  );

  /** Carga la foto del dispositivo o, si solo está en el servidor, una URL firmada. */
  constructor() {
    effect((onCleanup) => {
      const { local, remote } = this.paths();
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      this.url.set(null);
      this.failed.set(false);
      if (!local && !remote) return;
      const remoteUrl = () =>
        remote ? this.getPhotoUrl.execute(remote) : Promise.reject(new Error('Sin foto'));
      const load = local ? this.camera.getDisplayUrl(local).catch(remoteUrl) : remoteUrl();
      load.then(
        (url) => !cancelled && this.url.set(url),
        () => !cancelled && this.failed.set(true),
      );
    });
  }
}
