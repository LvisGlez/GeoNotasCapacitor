import { Component, inject } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cloudDownloadOutline } from 'ionicons/icons';
import { PwaUpdateService } from '../../../core/pwa/pwa-update.service';

@Component({
  selector: 'app-update-banner',
  imports: [IonButton, IonIcon],
  template: `
    @if (updates.available()) {
      <div class="update-banner" role="status">
        <ion-icon name="cloud-download-outline" aria-hidden="true" />
        <p>Hay una nueva versión de GeoNotas lista.</p>
        <ion-button size="small" (click)="updates.applyUpdate()">Reiniciar</ion-button>
      </div>
    }
  `,
  styles: `
    .update-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 12px;
      margin: 16px 16px 0;
      padding: 12px 12px 12px 16px;
      border-radius: 16px;
      background: rgba(var(--ion-color-primary-rgb), 0.12);
    }
    ion-icon {
      flex-shrink: 0;
      font-size: 22px;
      color: var(--ion-color-primary);
    }
    p {
      flex: 1;
      min-width: 180px;
      margin: 0;
      font-size: 0.875rem;
      line-height: 1.4;
    }
    ion-button {
      --border-radius: 10px;
      margin: 0 0 0 auto;
    }
  `,
})
export class UpdateBannerComponent {
  protected readonly updates = inject(PwaUpdateService);

  /** Registra el icono de actualización. */
  constructor() {
    addIcons({ cloudDownloadOutline });
  }
}
