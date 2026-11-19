import { Component, inject, input } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { locationOutline, mapOutline } from 'ionicons/icons';
import { MapsLauncherService } from '../../../device/maps-launcher.service';
import type { Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';

@Component({
  selector: 'app-note-location',
  imports: [IonButton, IonIcon, CoordinatesPipe],
  template: `
    @if (note().latitude !== null) {
      <section class="note-field" aria-label="Ubicación">
        <div class="note-field-header">
          <ion-icon name="location-outline" aria-hidden="true" />
          Ubicación
        </div>
        <p class="note-field-value">{{ note() | coordinates }}</p>
        <div class="note-field-actions">
          <ion-button fill="outline" size="small" (click)="openInMaps()">
            <ion-icon slot="start" name="map-outline" aria-hidden="true" />
            Abrir en mapas
          </ion-button>
        </div>
      </section>
    }
  `,
})
export class NoteLocationComponent {
  private readonly maps = inject(MapsLauncherService);

  readonly note = input.required<Note>();

  /** Registra los iconos de ubicación y mapa. */
  constructor() {
    addIcons({ locationOutline, mapOutline });
  }

  /** Abre la ubicación de la nota en la app de mapas o en Google Maps. */
  openInMaps(): void {
    const { latitude, longitude, title } = this.note();
    if (latitude === null || longitude === null) return;
    this.maps.open({ latitude, longitude }, title || 'Nota');
  }
}
