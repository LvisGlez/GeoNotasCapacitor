import { Component, computed, inject, input, output, signal } from '@angular/core';
import { IonButton, IonSpinner, IonText } from '@ionic/angular';
import { LocationService, toLocationErrorMessage } from '../../../device/location.service';
import type { Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';
import { MapPreviewComponent } from '../map-preview/map-preview.component';

@Component({
  selector: 'app-note-location-field',
  imports: [CoordinatesPipe, IonButton, IonSpinner, IonText, MapPreviewComponent],
  template: `
    <section class="location-field">
      <h2>Ubicación</h2>

      @if (busy()) {
        <p class="status">
          <ion-spinner name="crescent" />
          <span>Obteniendo ubicación…</span>
        </p>
      } @else if (point(); as current) {
        <app-map-preview [point]="current" [height]="160" label="Vista previa de la ubicación" />
        <p class="coordinates">{{ note() | coordinates }}</p>
      }

      @if (errorMessage(); as error) {
        <ion-text color="danger">
          <p class="error-message">{{ error }}</p>
        </ion-text>
      }

      <div class="actions">
        @if (hasLocation()) {
          <ion-button fill="outline" [disabled]="busy()" (click)="useCurrentLocation()">
            Actualizar
          </ion-button>
          <ion-button fill="clear" color="danger" [disabled]="busy()" (click)="clearLocation()">
            Quitar
          </ion-button>
        } @else {
          <ion-button fill="outline" [disabled]="busy()" (click)="useCurrentLocation()">
            Usar mi ubicación
          </ion-button>
        }
      </div>
    </section>
  `,
  styles: `
    .location-field {
      padding-top: 16px;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 1rem;
      font-weight: 600;
    }
    .status {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      color: var(--ion-color-medium);
    }
    .coordinates {
      margin: 8px 0 0;
      color: var(--ion-color-medium);
      font-size: 0.85rem;
      font-variant-numeric: tabular-nums;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
    }
  `,
})
export class NoteLocationFieldComponent {
  private readonly location = inject(LocationService);

  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();

  readonly busy = signal(false);
  readonly errorMessage = signal<string | null>(null);
  protected readonly point = computed(() => {
    const { latitude, longitude } = this.note();
    return latitude !== null && longitude !== null ? { latitude, longitude } : null;
  });
  protected readonly hasLocation = computed(() => this.point() !== null);

  /** Obtiene la ubicación actual del teléfono y la emite como latitud y longitud. */
  async useCurrentLocation(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.errorMessage.set(null);
    try {
      const { latitude, longitude } = await this.location.getCurrentPosition();
      this.changed.emit({ latitude, longitude });
    } catch (error) {
      this.errorMessage.set(toLocationErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  /** Quita la ubicación de la nota en edición. */
  clearLocation(): void {
    this.errorMessage.set(null);
    this.changed.emit({ latitude: null, longitude: null });
  }
}
