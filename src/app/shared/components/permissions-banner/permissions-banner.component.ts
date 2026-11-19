import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonIcon, IonRouterLink } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline, close } from 'ionicons/icons';
import { PermissionsService } from '../../../core/permissions/permissions.service';

@Component({
  selector: 'app-permissions-banner',
  imports: [IonButton, IonIcon, RouterLink, IonRouterLink],
  template: `
    @if (permissions.missing().length && !hidden()) {
      <div class="permissions-banner" role="status">
        <ion-icon name="alert-circle-outline" aria-hidden="true" />
        <p>Falta activar {{ missingText() }} para que GeoNotas funcione completa.</p>
        <div class="banner-actions">
          <ion-button size="small" routerLink="/settings">Revisar</ion-button>
          <ion-button
            size="small"
            fill="clear"
            color="medium"
            aria-label="Ocultar aviso"
            (click)="hidden.set(true)"
          >
            <ion-icon slot="icon-only" name="close" aria-hidden="true" />
          </ion-button>
        </div>
      </div>
    }
  `,
  styles: `
    .permissions-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 12px;
      margin: 16px 16px 0;
      padding: 12px 12px 12px 16px;
      border-radius: 16px;
      background: rgba(var(--ion-color-warning-rgb), 0.2);
    }
    .permissions-banner > ion-icon {
      flex-shrink: 0;
      font-size: 22px;
    }
    p {
      flex: 1;
      min-width: 180px;
      margin: 0;
      font-size: 0.875rem;
      line-height: 1.4;
    }
    .banner-actions {
      display: flex;
      align-items: center;
      margin-left: auto;
    }
    ion-button {
      --border-radius: 10px;
      margin: 0;
    }
  `,
})
export class PermissionsBannerComponent {
  protected readonly permissions = inject(PermissionsService);

  protected readonly hidden = signal(false);
  protected readonly missingText = computed(() =>
    new Intl.ListFormat('es', { type: 'conjunction' }).format(this.permissions.missing()),
  );

  /** Registra los iconos del aviso. */
  constructor() {
    addIcons({ alertCircleOutline, close });
  }
}
