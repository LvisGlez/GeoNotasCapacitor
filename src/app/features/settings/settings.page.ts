import { Component, computed, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  cameraOutline,
  checkmarkCircleOutline,
  downloadOutline,
  locationOutline,
  notificationsOutline,
  refreshOutline,
} from 'ionicons/icons';
import {
  detectPlatform,
  locationSteps,
  notificationSteps,
} from '../../core/permissions/permission-help';
import { PermissionsService } from '../../core/permissions/permissions.service';
import { PwaInstallService } from '../../core/pwa/pwa-install.service';
import { PwaUpdateService } from '../../core/pwa/pwa-update.service';
import type { PermissionAccess } from '../../device/permission-access';

interface StatusChip {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'medium';
}

/** Etiqueta del estado de un permiso; los que se piden al usarlos no cuentan como pendientes. */
function statusOf(access: PermissionAccess, askedOnUse = false): StatusChip {
  switch (access) {
    case 'granted':
      return { label: 'Activado', tone: 'success' };
    case 'denied':
      return { label: 'Bloqueado', tone: 'danger' };
    case 'unsupported':
      return { label: 'No disponible', tone: 'medium' };
    default:
      return askedOnUse
        ? { label: 'Se pide al usarla', tone: 'medium' }
        : { label: 'Falta activar', tone: 'warning' };
  }
}

@Component({
  selector: 'app-settings',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
  ],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss',
})
export class SettingsPage {
  protected readonly permissions = inject(PermissionsService);
  protected readonly installer = inject(PwaInstallService);
  protected readonly updates = inject(PwaUpdateService);

  private readonly platform = detectPlatform(this.permissions.isNative);
  protected readonly notificationSteps = notificationSteps(this.platform, window.location.host);
  protected readonly locationSteps = locationSteps(this.platform, window.location.host);
  protected readonly testMessage = signal<string | null>(null);
  protected readonly updateMessage = signal<string | null>(null);
  protected readonly missingText = computed(() =>
    new Intl.ListFormat('es', { type: 'conjunction' }).format(this.permissions.missing()),
  );
  protected readonly notificationsStatus = computed(() =>
    statusOf(this.permissions.notifications()),
  );
  protected readonly locationStatus = computed(() =>
    statusOf(this.permissions.locationAccess(), true),
  );
  protected readonly cameraStatus = computed(() => statusOf(this.permissions.cameraAccess(), true));
  protected readonly installStatus = computed<StatusChip>(() =>
    this.installer.state() === 'installed'
      ? { label: 'Instalada', tone: 'success' }
      : { label: 'Opcional', tone: 'medium' },
  );
  protected readonly updateStatus = computed<StatusChip>(() => {
    if (this.updates.available()) return { label: 'Nueva versión', tone: 'warning' };
    return this.updates.isEnabled
      ? { label: 'Al día', tone: 'success' }
      : { label: 'Solo en PWA', tone: 'medium' };
  });

  /** Registra los iconos y vuelve a leer los permisos al abrir la página. */
  constructor() {
    addIcons({
      alertCircleOutline,
      cameraOutline,
      checkmarkCircleOutline,
      downloadOutline,
      locationOutline,
      notificationsOutline,
      refreshOutline,
    });
    void this.permissions.refresh();
  }

  /** Recarga la app para leer el permiso nuevo; Safari no siempre lo actualiza sin recargar. */
  protected reload(): void {
    window.location.reload();
  }

  /** Envía una notificación de prueba y explica qué revisar si no aparece. */
  protected async sendTest(): Promise<void> {
    const sent = await this.permissions.sendTestNotification();
    this.testMessage.set(
      sent
        ? 'Te enviamos una notificación de prueba. Si no apareció, revisa las notificaciones de tu navegador en los ajustes del sistema (en Mac: Configuración del Sistema, Notificaciones) y que no esté activo No molestar.'
        : 'No se pudo enviar la prueba porque las notificaciones no están permitidas.',
    );
  }

  /** Busca una versión nueva de la PWA y avisa si ya está actualizada. */
  protected async checkForUpdates(): Promise<void> {
    this.updateMessage.set(null);
    const found = await this.updates.checkForUpdate(true);
    if (!found && !this.updates.available()) {
      this.updateMessage.set('Ya tienes la versión más reciente.');
    }
  }
}
