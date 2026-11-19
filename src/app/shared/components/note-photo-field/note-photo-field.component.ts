import { Component, computed, inject, input, output, signal } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline } from 'ionicons/icons';
import { CameraService } from '../../../device/camera.service';
import type { Note } from '../../../domain/models/note';
import { NotePhotoComponent } from '../note-photo/note-photo.component';

@Component({
  selector: 'app-note-photo-field',
  imports: [IonButton, IonIcon, NotePhotoComponent],
  template: `
    <section class="note-field" aria-label="Foto">
      <div class="note-field-header">
        <ion-icon name="camera-outline" aria-hidden="true" />
        Foto
      </div>
      @if (hasPhoto()) {
        <app-note-photo [note]="note()" />
      } @else {
        <p class="note-field-value">Sin foto</p>
      }
      @if (message(); as text) {
        <p class="note-field-message" role="status">{{ text }}</p>
      }
      <div class="note-field-actions">
        <ion-button fill="outline" size="small" (click)="takePhoto()">
          <ion-icon slot="start" name="camera-outline" aria-hidden="true" />
          {{ hasPhoto() ? 'Cambiar' : 'Tomar foto' }}
        </ion-button>
        @if (hasPhoto()) {
          <ion-button fill="clear" size="small" color="danger" (click)="removePhoto()">
            Quitar
          </ion-button>
        }
      </div>
    </section>
  `,
})
export class NotePhotoFieldComponent {
  private readonly camera = inject(CameraService);

  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();

  protected readonly message = signal<string | null>(null);
  protected readonly hasPhoto = computed(() =>
    Boolean(this.note().localPhotoPath || this.note().photoPath),
  );

  /** Registra el icono de la cámara. */
  constructor() {
    addIcons({ cameraOutline });
  }

  /** Toma una foto (en el navegador abre la cámara o el selector de archivos) y la asigna a la nota. */
  async takePhoto(): Promise<void> {
    this.message.set(null);
    try {
      const path = await this.camera.takePhoto(this.note().id);
      this.changed.emit({ localPhotoPath: path, photoPath: null });
    } catch (error) {
      if (!/cancel/i.test(error instanceof Error ? error.message : String(error))) {
        this.message.set('No se pudo tomar la foto. Revisa el permiso de la cámara.');
      }
    }
  }

  /** Quita la foto de la nota. */
  removePhoto(): void {
    this.message.set(null);
    this.changed.emit({ localPhotoPath: null, photoPath: null });
  }
}
