import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import type { GeoPoint } from '../domain/models/note';

@Injectable({ providedIn: 'root' })
export class MapsLauncherService {
  /** Construye la URL geo: con un marcador en las coordenadas. */
  buildGeoUrl(point: GeoPoint, label = 'Nota'): string {
    const coords = `${point.latitude},${point.longitude}`;
    return `geo:${coords}?q=${coords}(${encodeURIComponent(label)})`;
  }

  /** Abre las coordenadas en la app de mapas del teléfono o en Google Maps en el navegador. */
  open(point: GeoPoint, label?: string): void {
    if (Capacitor.isNativePlatform()) {
      window.location.href = this.buildGeoUrl(point, label);
      return;
    }
    const query = `${point.latitude},${point.longitude}`;
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener');
  }
}
