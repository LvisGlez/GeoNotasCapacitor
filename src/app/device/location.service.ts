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
