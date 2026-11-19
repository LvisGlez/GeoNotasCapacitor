import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alarmOutline } from 'ionicons/icons';
import type { PermissionAccess } from '../../device/permission-access';
import { ReminderService } from '../../device/reminder.service';
import type { Note } from '../../domain/models/note';
import { ObserveNotesUseCase } from '../../domain/use-cases/observe-notes.use-case';

const NOTIFICATION_TITLE = 'Recordatorio de GeoNotas';
/** Momento de la última revisión; sirve para entregar los recordatorios que vencieron con la app cerrada. */
const LAST_CHECK_KEY = 'geonotas.reminders.lastCheck';
/** setTimeout se dispara de inmediato con esperas mayores a unos 24.8 días; al cumplirse se revisa de nuevo. */
const MAX_TIMER_DELAY = 2_147_483_647;

/**
 * Recordatorios de la PWA. LocalNotifications en web usa `new Notification()`, que Chrome en Android
 * no permite, y pierde los avisos al recargar. Aquí se programan a partir de las notas de Dexie y se
 * muestran con el service worker.
 */
@Injectable()
export class WebReminderService extends ReminderService {
  private readonly observeNotes = inject(ObserveNotesUseCase);
  private readonly push = inject(SwPush);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastController);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private notes: Note[] = [];

  /** Programa los recordatorios de las notas guardadas y abre la nota al tocar su notificación. */
  start(): void {
    addIcons({ alarmOutline });
    this.observeNotes.execute().subscribe((notes) => {
      this.notes = notes;
      this.check();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.check();
    });
    this.push.notificationClicks.subscribe(({ notification }) => this.openNote(notification.data));
  }

  /** Pide el permiso; el aviso se programa solo cuando la nota guardada llega a la base local. */
  override async schedule(): Promise<boolean> {
    return this.requestPermission();
  }

  /** Pide el permiso del navegador; Safari solo lo muestra si se llama directo desde un clic. */
  override async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'default') await Notification.requestPermission();
    return Notification.permission === 'granted';
  }

  /** Consulta el permiso del navegador sin preguntar al usuario. */
  override async checkPermission(): Promise<PermissionAccess> {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission === 'default' ? 'prompt' : Notification.permission;
  }

  /** Quita el aviso pendiente de la nota. */
  override async cancel(noteId: string): Promise<void> {
    clearTimeout(this.timers.get(noteId));
    this.timers.delete(noteId);
  }

  /** Muestra los recordatorios vencidos desde la última revisión y programa los siguientes. */
  private check(): void {
    const now = Date.now();
    const lastCheck = Number(localStorage.getItem(LAST_CHECK_KEY)) || now;
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    for (const note of this.notes) {
      if (note.reminderAt === null) continue;
      if (note.reminderAt > now) {
        const delay = Math.min(note.reminderAt - now, MAX_TIMER_DELAY);
        this.timers.set(
          note.id,
          setTimeout(() => this.check(), delay),
        );
      } else if (note.reminderAt > lastCheck && note.updatedAt < note.reminderAt) {
        void this.show(note);
      }
    }
    localStorage.setItem(LAST_CHECK_KEY, String(now));
  }

  /** Envía una notificación de prueba para comprobar que el navegador y el sistema la muestran. */
  override async sendTest(): Promise<boolean> {
    if (!(await this.requestPermission())) return false;
    return this.notify(
      'GeoNotas',
      'Las notificaciones funcionan. Así te llegarán tus recordatorios.',
    );
  }

  /** Avisa del recordatorio con una notificación y, si la app está a la vista, también dentro de ella. */
  private async show(note: Note): Promise<void> {
    if (document.visibilityState === 'visible') void this.showInApp(note);
    await this.notify(NOTIFICATION_TITLE, note.title, note.id);
  }

  /** Muestra el recordatorio dentro de la app, por si el sistema oculta la notificación. */
  private async showInApp(note: Note): Promise<void> {
    const toast = await this.toasts.create({
      header: NOTIFICATION_TITLE,
      message: note.title,
      icon: 'alarm-outline',
      position: 'top',
      buttons: [
        { text: 'Ver nota', handler: () => this.openNote({ noteId: note.id }) },
        { text: 'Cerrar', role: 'cancel' },
      ],
    });
    await toast.present();
  }

  /** Muestra una notificación del sistema con el service worker o, si no está listo, con la API del navegador. */
  private async notify(title: string, body: string, noteId?: string): Promise<boolean> {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const options: NotificationOptions = {
      body,
      tag: noteId ? `reminder-${noteId}` : 'geonotas-prueba',
      icon: 'icons/icon-192.png',
      // El service worker de Angular enfoca la app abierta o la abre en la nota.
      data: noteId
        ? {
            noteId,
            onActionClick: {
              default: { operation: 'focusLastFocusedOrOpen', url: `notes/${noteId}` },
            },
          }
        : undefined,
    };
    try {
      const registration = this.push.isEnabled
        ? await navigator.serviceWorker.getRegistration()
        : undefined;
      if (registration) {
        await registration.showNotification(title, options);
        return true;
      }
    } catch (error) {
      console.warn('[GeoNotas] El service worker no mostró la notificación.', error);
    }
    try {
      const notification = new Notification(title, options);
      notification.onclick = () => {
        window.focus();
        this.openNote(options.data);
      };
      return true;
    } catch (error) {
      console.warn('[GeoNotas] El navegador no mostró la notificación.', error);
      return false;
    }
  }

  /** Abre el detalle de la nota que viene en los datos de la notificación. */
  private openNote(data: unknown): void {
    const noteId = (data as { noteId?: unknown } | null)?.noteId;
    if (typeof noteId === 'string') void this.router.navigate(['/notes', noteId]);
  }
}
