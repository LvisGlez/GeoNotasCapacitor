import { describe, expect, it } from 'vitest';
import { buildTileGrid, TILE_SIZE } from './map-tiles';

describe('buildTileGrid', () => {
  it('arma una cuadrícula de 5 x 3 teselas de OpenStreetMap', () => {
    const grid = buildTileGrid({ latitude: 22.22538, longitude: -102.30951 });

    expect(grid.tiles).toHaveLength(15);
    expect(grid.tiles[0].url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/16\/\d+\/\d+\.png$/);
    expect(grid.tiles[14]).toMatchObject({ left: 4 * TILE_SIZE, top: 2 * TILE_SIZE });
  });

  it('pone el punto dentro de la tesela central', () => {
    const grid = buildTileGrid({ latitude: 22.22538, longitude: -102.30951 });

    expect(grid.offsetX).toBeGreaterThanOrEqual(2 * TILE_SIZE);
    expect(grid.offsetX).toBeLessThan(3 * TILE_SIZE);
    expect(grid.offsetY).toBeGreaterThanOrEqual(TILE_SIZE);
    expect(grid.offsetY).toBeLessThan(2 * TILE_SIZE);
  });

  it('calcula la tesela correcta para un punto conocido', () => {
    // Zócalo de la Ciudad de México a zoom 16: tesela x = 14721, y = 29160 (fórmula estándar de OpenStreetMap).
    const grid = buildTileGrid({ latitude: 19.432608, longitude: -99.133209 }, 16, 1, 1);

    expect(grid.tiles[0].url).toBe('https://tile.openstreetmap.org/16/14721/29160.png');
  });

  it('da la vuelta al mundo en el meridiano 180', () => {
    const grid = buildTileGrid({ latitude: 0, longitude: 179.999 }, 2, 5, 1);

    expect(grid.tiles.map((t) => t.url.split('/')[4])).toEqual(['1', '2', '3', '0', '1']);
  });

  it('omite las filas fuera del mapa cerca de los polos', () => {
    const grid = buildTileGrid({ latitude: 89, longitude: 0 }, 2, 1, 3);

    expect(grid.tiles.map((t) => t.url.split('/')[5])).toEqual(['0.png', '1.png']);
  });
});
