import type { GeoPoint } from '../../../domain/models/note';

export const TILE_SIZE = 256;

export interface MapTile {
  url: string;
  left: number;
  top: number;
}

export interface TileGrid {
  tiles: MapTile[];
  /** Posición del punto dentro de la cuadrícula, en píxeles. */
  offsetX: number;
  offsetY: number;
}

/** Calcula las teselas de OpenStreetMap que rodean el punto, con el punto en el centro. */
export function buildTileGrid(point: GeoPoint, zoom = 16, cols = 5, rows = 3): TileGrid {
  const n = 2 ** zoom;
  const latitude = Math.max(-85.0511, Math.min(85.0511, point.latitude));
  const latRad = (latitude * Math.PI) / 180;
  const x = ((point.longitude + 180) / 360) * n;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;

  const firstX = Math.floor(x) - Math.floor(cols / 2);
  const firstY = Math.floor(y) - Math.floor(rows / 2);
  const tiles: MapTile[] = [];
  for (let row = 0; row < rows; row++) {
    const tileY = firstY + row;
    if (tileY < 0 || tileY >= n) continue;
    for (let col = 0; col < cols; col++) {
      const tileX = (((firstX + col) % n) + n) % n;
      tiles.push({
        url: `https://tile.openstreetmap.org/${zoom}/${tileX}/${tileY}.png`,
        left: col * TILE_SIZE,
        top: row * TILE_SIZE,
      });
    }
  }
  return {
    tiles,
    offsetX: (x - firstX) * TILE_SIZE,
    offsetY: (y - firstY) * TILE_SIZE,
  };
}
