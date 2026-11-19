import { Injectable, computed, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CameraService } from '../../device/camera.service';
import { LocationService } from '../../device/location.service';
import type { PermissionAccess } from '../../device/permission-access';
import { ReminderService } from '../../device/reminder.service';

/** Estado compartido de los permisos que usa la app, para mostrar qué falta activar. */
@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private readonly reminders = inject(ReminderService);
  private readonly location = inject(LocationService);
  private readonly camera = inject(CameraService);

  readonly isNative = Capacitor.isNativePlatform();
  readonly notifications = signal<PermissionAccess>('granted');
  readonly locationAccess = signal<PermissionAccess>('granted');
  readonly cameraAccess = signal<PermissionAccess>('granted');

  /**
   * Lo que falta activar. Las notificaciones se piden antes porque deben estar listas a la hora del
   * recordatorio; la ubicación y la cámara solo cuentan si están bloqueadas, porque se piden al usarlas.
   */
  readonly missing = computed(() => [
    ...(['prompt', 'denied'].includes(this.notifications()) ? ['las notificaciones'] : []),
    ...(this.locationAccess() === 'denied' ? ['la ubicación'] : []),
    ...(this.cameraAccess() === 'denied' ? ['la cámara'] : []),
  ]);

  /** Consulta los permisos y los vuelve a consultar cuando el usuario regresa a la app. */
  constructor() {
    void this.refresh();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void this.refresh();
    };
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('focus', refreshWhenVisible);
  }

  /** Lee el estado actual de cada permiso sin preguntar al usuario. */
  async refresh(): Promise<void> {
    const [notifications, location, camera] = await Promise.all([
      this.reminders.checkPermission(),
      this.location.checkPermission(),
      this.camera.checkPermission(),
    ]);
    this.notifications.set(notifications);
    this.locationAccess.set(location);
    this.cameraAccess.set(camera);
  }

  /** Pide el permiso de notificaciones; llámalo directo desde un clic para que Safari pregunte. */
  async enableNotifications(): Promise<void> {
    await this.reminders.requestPermission();
    await this.refresh();
  }

  /** Pide el permiso de ubicación. */
  async enableLocation(): Promise<void> {
    await this.location.requestPermission();
    await this.refresh();
  }

  /** Pide el permiso de la cámara. */
  async enableCamera(): Promise<void> {
    await this.camera.requestPermission();
    await this.refresh();
  }

  /** Envía una notificación de prueba y devuelve si se pudo enviar. */
  sendTestNotification(): Promise<boolean> {
    return this.reminders.sendTest();
  }
}
