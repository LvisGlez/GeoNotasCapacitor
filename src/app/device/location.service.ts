import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import type { GeoPoint } from '../domain/models/note';
import { type PermissionAccess, toPermissionAccess } from './permission-access';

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

  /** Consulta el permiso de ubicación sin preguntar al usuario. */
  async checkPermission(): Promise<PermissionAccess> {
    try {
      return toPermissionAccess((await Geolocation.checkPermissions()).location);
    } catch {
      return 'geolocation' in navigator ? 'prompt' : 'unsupported';
    }
  }

  /** Pide el permiso obteniendo la ubicación, que es lo que hace aparecer la pregunta del sistema. */
  async requestPermission(): Promise<boolean> {
    try {
      await this.getCurrentPosition();
      return true;
    } catch {
      return false;
    }
  }
}
