import { Injectable, signal } from '@angular/core';
import { Network } from '@capacitor/network';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly online = signal(true);

  readonly isOnline = this.online.asReadonly();

  /** Lee el estado inicial de la red y escucha sus cambios. */
  constructor() {
    void Network.getStatus().then((status) => this.online.set(status.connected));
    void Network.addListener('networkStatusChange', (status) => this.online.set(status.connected));
  }
}
