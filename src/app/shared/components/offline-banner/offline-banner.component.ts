import { Component, inject } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cloudOfflineOutline } from 'ionicons/icons';
import { NetworkService } from '../../../core/network/network.service';

@Component({
  selector: 'app-offline-banner',
  imports: [IonIcon],
  host: { role: 'status' },
  template: `
    @if (!network.isOnline()) {
      <div class="offline-banner">
        <ion-icon name="cloud-offline-outline" aria-hidden="true" />
        <span>
          Sin conexión. Tus cambios se guardan en este dispositivo y se sincronizan al volver la
          señal.
        </span>
      </div>
    }
  `,
  styles: `
    .offline-banner {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px;
      font-size: 0.8125rem;
      line-height: 1.35;
      background: var(--ion-color-warning);
      color: var(--ion-color-warning-contrast);
    }
    ion-icon {
      flex-shrink: 0;
      font-size: 20px;
    }
  `,
})
export class OfflineBannerComponent {
  protected readonly network = inject(NetworkService);

  /** Registra el icono del aviso. */
  constructor() {
    addIcons({ cloudOfflineOutline });
  }
}
