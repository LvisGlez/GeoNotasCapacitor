import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { IonButton, IonSpinner, IonText } from '@ionic/angular';
import { CameraService, toCameraErrorMessage } from '../../../device/camera.service';
import type { Note } from '../../../domain/models/note';

@Component({
  selector: 'app-note-photo-field',
  imports: [IonButton, IonSpinner, IonText],
  template: `
    <section class="photo-field">
      <h2>Foto</h2>

      @if (previewUrl(); as url) {
        <img class="preview" [src]="url" alt="Foto de la nota" />
      } @else if (hasRemotePhoto()) {
        <p class="hint">La foto está guardada en la nube.</p>
      }

      @if (errorMessage(); as error) {
        <ion-text color="danger">
          <p class="error-message">{{ error }}</p>
        </ion-text>
      }

      <div class="actions">
        @if (busy()) {
          <ion-spinner name="crescent" />
        }
        @if (hasPhoto()) {
          <ion-button fill="outline" [disabled]="busy()" (click)="takePhoto()">Cambiar</ion-button>
          <ion-button fill="clear" color="danger" [disabled]="busy()" (click)="removePhoto()">
            Quitar
          </ion-button>
        } @else {
          <ion-button fill="outline" [disabled]="busy()" (click)="takePhoto()">
            Tomar foto
          </ion-button>
        }
      </div>
    </section>
  `,
  styles: `
    .photo-field {
      padding-top: 16px;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 1rem;
      font-weight: 600;
    }
    .preview {
      display: block;
      width: 100%;
      max-height: 280px;
      object-fit: cover;
      border-radius: 8px;
    }
    .hint {
      margin: 0;
      color: var(--ion-color-medium);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
    }
  `,
})
export class NotePhotoFieldComponent {
  private readonly camera = inject(CameraService);

  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();

  private readonly localPath = computed(() => this.note().localPhotoPath);
  private readonly version = signal(0);
  private previewRequest = 0;

  readonly previewUrl = signal<string | null>(null);
  readonly busy = signal(false);
  readonly errorMessage = signal<string | null>(null);
  protected readonly hasPhoto = computed(
    () => this.note().localPhotoPath !== null || this.note().photoPath !== null,
  );
  protected readonly hasRemotePhoto = computed(
    () => this.note().localPhotoPath === null && this.note().photoPath !== null,
  );

  /** Recarga la vista previa cuando cambia la ruta local o se toma una foto nueva. */
  constructor() {
    effect(() => {
      const path = this.localPath();
      const version = this.version();
      untracked(() => void this.loadPreview(path, version));
    });
  }

  /** Abre la cámara y emite la ruta local de la foto nueva. */
  async takePhoto(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.errorMessage.set(null);
    try {
      const path = await this.camera.takePhoto(this.note().id);
      this.changed.emit({ localPhotoPath: path, photoPath: null });
      this.version.update((current) => current + 1);
    } catch (error) {
      this.errorMessage.set(toCameraErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Quita la foto de la nota en edición. */
  removePhoto(): void {
    this.errorMessage.set(null);
    this.changed.emit({ localPhotoPath: null, photoPath: null });
  }

  /** Obtiene la URL de la foto local e ignora las respuestas que ya no son las más recientes. */
  private async loadPreview(path: string | null, version: number): Promise<void> {
    const request = ++this.previewRequest;
    if (!path) {
      this.previewUrl.set(null);
      return;
    }
    try {
      const url = await this.camera.getDisplayUrl(path);
      if (request === this.previewRequest) this.previewUrl.set(withVersion(url, version));
    } catch {
      if (request === this.previewRequest) this.previewUrl.set(null);
    }
  }
}

/** Agrega la versión a la URL para que el WebView no muestre una foto anterior guardada en caché. */
function withVersion(url: string, version: number): string {
  if (version === 0 || url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}v=${version}`;
}
