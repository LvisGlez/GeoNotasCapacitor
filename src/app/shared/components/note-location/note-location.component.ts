import { Component, computed, inject, input } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { mapOutline } from 'ionicons/icons';
import { MapsLauncherService } from '../../../device/maps-launcher.service';
import type { GeoPoint, Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';

@Component({
  selector: 'app-note-location',
  imports: [CoordinatesPipe, IonButton, IonIcon],
  template: `
    @if (point()) {
      <section class="note-location">
        <h2>Ubicación</h2>
        <p class="coordinates">{{ note() | coordinates }}</p>
        <ion-button fill="outline" (click)="openInMaps()">
          <ion-icon slot="start" name="map-outline" />
          Abrir en mapas
        </ion-button>
      </section>
    }
  `,
  styles: `
    .note-location {
      padding-top: 16px;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 1rem;
      font-weight: 600;
    }
    .coordinates {
      margin: 0 0 8px;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class NoteLocationComponent {
  private readonly maps = inject(MapsLauncherService);

  readonly note = input.required<Note>();

  protected readonly point = computed<GeoPoint | null>(() => {
    const { latitude, longitude } = this.note();
    return latitude !== null && longitude !== null ? { latitude, longitude } : null;
  });

  /** Registra el icono del botón de mapas. */
  constructor() {
    addIcons({ mapOutline });
  }

  /** Abre la ubicación de la nota en la app de mapas, con el título como etiqueta. */
  openInMaps(): void {
    const point = this.point();
    if (!point) return;
    this.maps.open(point, this.note().title.trim() || 'Nota');
  }
}
