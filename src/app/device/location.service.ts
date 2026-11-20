import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import type { GeoPoint } from '../domain/models/note';

@Injectable({ providedIn: 'root' })
export class LocationService {
  /** Obtiene la ubicación actual; el sistema pide el permiso si hace falta. */
  async getCurrentPosition(): Promise<GeoPoint> {
    const { coords } = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 15000,
    });
    return { latitude: coords.latitude, longitude: coords.longitude };
  }
}

/** Traduce un error de la ubicación a un mensaje en español para el usuario. */
export function toLocationErrorMessage(error: unknown): string {
  const details = typeof error === 'object' && error !== null ? error : {};
  const code = 'code' in details ? details.code : undefined;
  const message =
    'message' in details && typeof details.message === 'string'
      ? details.message.toLowerCase()
      : '';
  if (message.includes('enable') || message.includes('turned off')) {
    return 'Activa la ubicación del teléfono e intenta de nuevo.';
  }
  if (code === 1 || message.includes('denied') || message.includes('permission')) {
    return 'Permite el acceso a la ubicación en Ajustes.';
  }
  if (code === 3 || message.includes('timeout') || message.includes('in time')) {
    return 'No se pudo obtener la ubicación a tiempo. Intenta en un lugar abierto.';
  }
  return 'No se pudo obtener la ubicación. Intenta de nuevo.';
}
