import { Component, computed, inject, input } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { mapOutline } from 'ionicons/icons';
import { MapsLauncherService } from '../../../device/maps-launcher.service';
import type { GeoPoint, Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';
import { MapPreviewComponent } from '../map-preview/map-preview.component';

@Component({
  selector: 'app-note-location',
  imports: [CoordinatesPipe, IonButton, IonIcon, MapPreviewComponent],
  template: `
    @if (point(); as current) {
      <section class="note-location">
        <h2>Ubicación</h2>
        <app-map-preview [point]="current" [height]="200" (pressed)="openInMaps()" />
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
      margin: 8px 0;
      color: var(--ion-color-medium);
      font-size: 0.85rem;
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
