import { Component, computed, inject, input, output, signal } from '@angular/core';
import { IonButton, IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { locateOutline, locationOutline } from 'ionicons/icons';
import { LocationService } from '../../../device/location.service';
import type { Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';

@Component({
  selector: 'app-note-location-field',
  imports: [IonButton, IonIcon, IonSpinner, CoordinatesPipe],
  template: `
    <section class="note-field" aria-label="Ubicación">
      <div class="note-field-header">
        <ion-icon name="location-outline" aria-hidden="true" />
        Ubicación
      </div>
      <p class="note-field-value">
        {{ hasLocation() ? (note() | coordinates) : 'Sin ubicación' }}
      </p>
      @if (message(); as text) {
        <p class="note-field-message" role="status">{{ text }}</p>
      }
      <div class="note-field-actions">
        <ion-button
          fill="outline"
          size="small"
          [disabled]="locating()"
          (click)="useCurrentLocation()"
        >
          @if (locating()) {
            <ion-spinner name="crescent" aria-label="Obteniendo tu ubicación" />
          } @else {
            <ion-icon slot="start" name="locate-outline" aria-hidden="true" />
            {{ hasLocation() ? 'Actualizar' : 'Usar mi ubicación' }}
          }
        </ion-button>
        @if (hasLocation()) {
          <ion-button fill="clear" size="small" color="danger" (click)="clearLocation()">
            Quitar
          </ion-button>
        }
      </div>
    </section>
  `,
})
export class NoteLocationFieldComponent {
  private readonly location = inject(LocationService);

  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();

  protected readonly locating = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly hasLocation = computed(() => this.note().latitude !== null);

  /** Registra los iconos de ubicación. */
  constructor() {
    addIcons({ locateOutline, locationOutline });
  }

  /** Pide la ubicación actual (el navegador o el teléfono piden el permiso) y la asigna a la nota. */
  async useCurrentLocation(): Promise<void> {
    this.locating.set(true);
    this.message.set(null);
    try {
      const { latitude, longitude } = await this.location.getCurrentPosition();
      this.changed.emit({ latitude, longitude });
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      this.message.set(
        /denied|permission|permiso/i.test(text)
          ? 'Permite el acceso a tu ubicación para registrarla en la nota.'
          : 'No se pudo obtener tu ubicación. Intenta de nuevo.',
      );
    } finally {
      this.locating.set(false);
    }
  }

  /** Quita la ubicación de la nota. */
  clearLocation(): void {
    this.message.set(null);
    this.changed.emit({ latitude: null, longitude: null });
  }
}
