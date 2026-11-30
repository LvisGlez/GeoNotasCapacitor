import { Component, computed, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { location } from 'ionicons/icons';
import type { GeoPoint } from '../../../domain/models/note';
import { buildTileGrid, TILE_SIZE } from './map-tiles';

@Component({
  selector: 'app-map-preview',
  imports: [IonIcon],
  template: `
    <button
      type="button"
      class="map"
      [style.height.px]="height()"
      [attr.aria-label]="label()"
      (click)="pressed.emit()"
    >
      <div
        class="tiles"
        [style.width.px]="gridWidth"
        [style.height.px]="gridHeight"
        [style.transform]="transform()"
      >
        @for (tile of grid().tiles; track tile.url) {
          <img
            [src]="tile.url"
            alt=""
            draggable="false"
            [style.left.px]="tile.left"
            [style.top.px]="tile.top"
            (error)="hide($event)"
          />
        }
      </div>
      <ion-icon class="marker" name="location" color="danger" aria-hidden="true" />
      <span class="attribution">© OpenStreetMap</span>
    </button>
  `,
  styles: `
    :host {
      display: block;
    }
    .map {
      position: relative;
      display: block;
      width: 100%;
      max-width: 720px;
      padding: 0;
      overflow: hidden;
      border: 0;
      border-radius: 12px;
      background: var(--ion-color-step-150, #d9d9d9);
      cursor: pointer;
    }
    .tiles {
      position: absolute;
      top: 50%;
      left: 50%;
    }
    img {
      position: absolute;
      width: 256px;
      height: 256px;
      user-select: none;
    }
    .marker {
      position: absolute;
      top: 50%;
      left: 50%;
      font-size: 36px;
      transform: translate(-50%, -100%);
      filter: drop-shadow(0 2px 2px rgb(0 0 0 / 40%));
    }
    .attribution {
      position: absolute;
      right: 0;
      bottom: 0;
      padding: 1px 6px;
      font-size: 0.65rem;
      color: #333;
      background: rgb(255 255 255 / 75%);
      border-top-left-radius: 6px;
    }
  `,
})
export class MapPreviewComponent {
  readonly point = input.required<GeoPoint>();
  readonly height = input(180);
  readonly label = input('Abrir la ubicación en mapas');
  readonly pressed = output<void>();

  protected readonly gridWidth = 5 * TILE_SIZE;
  protected readonly gridHeight = 3 * TILE_SIZE;
  readonly grid = computed(() => buildTileGrid(this.point()));
  protected readonly transform = computed(
    () => `translate(${-this.grid().offsetX}px, ${-this.grid().offsetY}px)`,
  );

  /** Registra el icono del marcador. */
  constructor() {
    addIcons({ location });
  }

  /** Oculta una tesela que no cargó, por ejemplo sin conexión. */
  protected hide(event: Event): void {
    (event.target as HTMLElement).style.visibility = 'hidden';
  }
}
