import { Injectable } from '@angular/core';
import {
  type ActionPerformed,
  LocalNotifications,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type { Note } from '../domain/models/note';

/** Facade: oculta LocalNotifications, sus permisos y sus ids numéricos. */
@Injectable({ providedIn: 'root' })
export class ReminderService {
  /** Programa el recordatorio de una nota y devuelve si quedó agendado. */
  async schedule(note: Pick<Note, 'id' | 'title'>, at: number): Promise<boolean> {
    if (!(await this.ensurePermission())) return false;
    await this.cancel(note.id);
    await LocalNotifications.schedule({
      notifications: [this.toNotification(note, at)],
    });
    return true;
  }

  /** Cancela el recordatorio de una nota, si existe. */
  async cancel(noteId: string): Promise<void> {
    await LocalNotifications.cancel({ notifications: [{ id: toNotificationId(noteId) }] });
  }

  /** Llama al handler con el id de la nota cada vez que el usuario toca una notificación. */
  async onNotificationTap(handler: (noteId: string) => void): Promise<void> {
    await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      const noteId = noteIdFromAction(action);
      if (noteId) handler(noteId);
    });
  }

  /** Programa los recordatorios futuros de las notas y cancela los que ya no corresponden. */
  async rescheduleAll(notes: Note[]): Promise<void> {
    const { display } = await LocalNotifications.checkPermissions();
    if (display !== 'granted') return;
    const { notifications } = await LocalNotifications.getPending();
    const plan = planReschedule(
      notes,
      notifications.map((pending) => pending.id),
      Date.now(),
    );
    if (plan.toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: plan.toCancel.map((id) => ({ id })) });
    }
    if (plan.toSchedule.length > 0) {
      await LocalNotifications.schedule({
        notifications: plan.toSchedule.map((note) => this.toNotification(note, note.reminderAt!)),
      });
    }
  }

  /** Pide el permiso de notificaciones si todavía no se ha concedido. */
  private async ensurePermission(): Promise<boolean> {
    let { display } = await LocalNotifications.checkPermissions();
    if (display !== 'granted') {
      ({ display } = await LocalNotifications.requestPermissions());
    }
    return display === 'granted';
  }

  /** Arma la notificación del recordatorio de una nota. */
  private toNotification(note: Pick<Note, 'id' | 'title'>, at: number): LocalNotificationSchema {
    return {
      id: toNotificationId(note.id),
      title: 'Recordatorio de GeoNotas',
      body: note.title,
      schedule: { at: new Date(at), allowWhileIdle: true },
      extra: { noteId: note.id },
    };
  }
}

/** Extrae el id de la nota que viaja en extra.noteId, o null si no viene. */
export function noteIdFromAction(action: ActionPerformed): string | null {
  const noteId: unknown = action.notification?.extra?.noteId;
  return typeof noteId === 'string' && noteId ? noteId : null;
}

/** Convierte el uuid de la nota en un id entero positivo y estable. */
export function toNotificationId(noteId: string): number {
  let hash = 0x811c9dc5;
  for (const char of noteId) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  }
  return hash & 0x7fffffff;
}

/** Decide qué recordatorios programar y qué notificaciones pendientes cancelar. */
export function planReschedule(
  notes: Note[],
  pendingIds: number[],
  now: number,
): { toSchedule: Note[]; toCancel: number[] } {
  const toSchedule = notes.filter(
    (note) => !note.deleted && note.reminderAt !== null && note.reminderAt > now,
  );
  const keep = new Set(toSchedule.map((note) => toNotificationId(note.id)));
  const toCancel = pendingIds.filter((id) => !keep.has(id));
  return { toSchedule, toCancel };
}
