import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { IonSpinner, IonText } from '@ionic/angular';
import { CameraService } from '../../../device/camera.service';
import type { Note } from '../../../domain/models/note';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';

@Component({
  selector: 'app-note-photo',
  imports: [IonSpinner, IonText],
  host: { '[class.thumb]': "variant() === 'thumb'" },
  template: `
    @if (url(); as src) {
      <img class="photo" [src]="src" alt="Foto de la nota" />
    } @else if (loading()) {
      <div class="loading">
        <ion-spinner name="crescent" />
      </div>
    } @else if (errorMessage() && variant() === 'thumb') {
      <div class="placeholder" aria-hidden="true"></div>
    } @else if (errorMessage(); as error) {
      <ion-text color="medium">
        <p class="error-message">{{ error }}</p>
      </ion-text>
    }
  `,
  styles: `
    :host {
      display: block;
      padding-top: 16px;
    }
    .photo {
      display: block;
      width: 100%;
      max-height: 360px;
      object-fit: cover;
      border-radius: 8px;
    }
    .loading {
      display: flex;
      justify-content: center;
      padding: 16px 0;
    }
    .error-message {
      margin: 0;
    }
    :host(.thumb) {
      padding-top: 0;
      width: 64px;
      height: 64px;
      flex: none;
    }
    :host(.thumb) .photo,
    :host(.thumb) .placeholder {
      width: 64px;
      height: 64px;
      border-radius: 8px;
    }
    :host(.thumb) .placeholder {
      background: var(--ion-color-step-150, #d9d9d9);
    }
    :host(.thumb) .loading {
      padding: 0;
      height: 64px;
      align-items: center;
    }
  `,
})
export class NotePhotoComponent {
  private readonly camera = inject(CameraService);
  private readonly getPhotoUrl = inject(GetPhotoUrlUseCase);

  readonly note = input.required<Note>();
  readonly variant = input<'full' | 'thumb'>('full');

  private readonly localPath = computed(() => this.note().localPhotoPath);
  private readonly remotePath = computed(() => this.note().photoPath);
  private readonly updatedAt = computed(() => this.note().updatedAt);
  private request = 0;

  readonly url = signal<string | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  /** Carga la foto cuando cambia su ruta local o remota, o cuando se modifica la nota. */
  constructor() {
    effect(() => {
      const localPath = this.localPath();
      const remotePath = this.remotePath();
      const version = this.updatedAt();
      untracked(() => void this.load(localPath, remotePath, version));
    });
  }

  /** Obtiene la URL de la foto e ignora las respuestas que ya no son las más recientes. */
  private async load(
    localPath: string | null,
    remotePath: string | null,
    version: number,
  ): Promise<void> {
    const request = ++this.request;
    this.errorMessage.set(null);
    if (!localPath && !remotePath) {
      this.url.set(null);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    try {
      const url = await this.resolveUrl(localPath, remotePath, version);
      if (request === this.request) this.url.set(url);
    } catch {
      if (request === this.request) {
        this.url.set(null);
        this.errorMessage.set('No se pudo cargar la foto. Revisa tu conexión.');
      }
    } finally {
      if (request === this.request) this.loading.set(false);
    }
  }

  /** Usa la foto del teléfono y, si no está, pide una URL firmada de la foto del servidor. */
  private async resolveUrl(
    localPath: string | null,
    remotePath: string | null,
    version: number,
  ): Promise<string> {
    if (localPath) {
      try {
        return withVersion(await this.camera.getDisplayUrl(localPath), version);
      } catch (error) {
        if (!remotePath) throw error;
      }
    }
    return this.getPhotoUrl.execute(remotePath ?? '');
  }
}

/** Agrega la versión a la URL local para que el WebView no muestre una foto anterior guardada en caché. */
function withVersion(url: string, version: number): string {
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${version}`;
}
