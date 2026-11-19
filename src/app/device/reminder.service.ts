import { Injectable } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Note } from '../domain/models/note';
import { type PermissionAccess, toPermissionAccess } from './permission-access';

/** Facade: oculta LocalNotifications, sus permisos y sus ids numéricos. */
@Injectable({ providedIn: 'root' })
export class ReminderService {
  /** Programa el recordatorio de una nota y devuelve si quedó agendado. */
  async schedule(note: Pick<Note, 'id' | 'title'>, at: number): Promise<boolean> {
    if (!(await this.requestPermission())) return false;
    await this.cancel(note.id);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: this.toNotificationId(note.id),
          title: 'Recordatorio de GeoNotas',
          body: note.title,
          schedule: { at: new Date(at), allowWhileIdle: true },
          extra: { noteId: note.id },
        },
      ],
    });
    return true;
  }

  /** Cancela el recordatorio de una nota, si existe. */
  async cancel(noteId: string): Promise<void> {
    await LocalNotifications.cancel({ notifications: [{ id: this.toNotificationId(noteId) }] });
  }

  /** Pide el permiso de notificaciones si todavía no se ha concedido; llámalo desde un toque del usuario. */
  async requestPermission(): Promise<boolean> {
    let { display } = await LocalNotifications.checkPermissions();
    if (display !== 'granted') {
      ({ display } = await LocalNotifications.requestPermissions());
    }
    return display === 'granted';
  }

  /** Envía una notificación de prueba en un segundo para comprobar que los avisos llegan. */
  async sendTest(): Promise<boolean> {
    if (!(await this.requestPermission())) return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1,
          title: 'GeoNotas',
          body: 'Las notificaciones funcionan. Así te llegarán tus recordatorios.',
          schedule: { at: new Date(Date.now() + 1000) },
        },
      ],
    });
    return true;
  }

  /** Consulta el permiso de notificaciones sin preguntar al usuario. */
  async checkPermission(): Promise<PermissionAccess> {
    try {
      return toPermissionAccess((await LocalNotifications.checkPermissions()).display);
    } catch {
      return 'unsupported';
    }
  }

  /** Convierte el uuid de la nota en un id entero positivo y estable. */
  private toNotificationId(noteId: string): number {
    let hash = 0x811c9dc5;
    for (const char of noteId) {
      hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
    }
    return hash & 0x7fffffff;
  }
}
