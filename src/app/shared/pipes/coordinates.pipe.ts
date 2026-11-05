import { Pipe, type PipeTransform } from '@angular/core';
import type { Note } from '../../domain/models/note';

@Pipe({ name: 'coordinates' })
export class CoordinatesPipe implements PipeTransform {
  /** Formatea latitud y longitud con cinco decimales. */
  transform(point: Pick<Note, 'latitude' | 'longitude'> | null | undefined): string {
    if (!point || point.latitude === null || point.longitude === null) return '';
    return `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
  }
}
