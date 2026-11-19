import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { ToastController } from '@ionic/angular';
import { NEVER, Subject } from 'rxjs';
import { createNote, type Note } from '../../domain/models/note';
import { ObserveNotesUseCase } from '../../domain/use-cases/observe-notes.use-case';
import { WebReminderService } from './web-reminder.service';

/** Notification falso que guarda el texto de cada aviso mostrado. */
class FakeNotification {
  static permission: NotificationPermission = 'granted';
  static readonly shown: string[] = [];
  onclick: (() => void) | null = null;

  /** Registra el aviso en lugar de mostrarlo. */
  constructor(_title: string, options: NotificationOptions) {
    FakeNotification.shown.push(options.body ?? '');
  }
}

describe('WebReminderService', () => {
  const now = 1_700_000_000_000;
  const minute = 60_000;
  let notes: Subject<Note[]>;
  let service: WebReminderService;
  const toasts = { create: vi.fn(async () => ({ present: async () => undefined })) };

  /** Crea una nota con recordatorio, guardada en el momento indicado. */
  function noteWithReminder(id: string, reminderAt: number, updatedAt: number): Note {
    return { ...createNote(id, updatedAt), title: `Nota ${id}`, reminderAt };
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    vi.stubGlobal('Notification', FakeNotification);
    FakeNotification.shown.length = 0;
    toasts.create.mockClear();
    localStorage.clear();
    notes = new Subject<Note[]>();
    TestBed.configureTestingModule({
      providers: [
        WebReminderService,
        { provide: ObserveNotesUseCase, useValue: { execute: () => notes } },
        { provide: SwPush, useValue: { isEnabled: false, notificationClicks: NEVER } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: ToastController, useValue: toasts },
      ],
    });
    service = TestBed.inject(WebReminderService);
    service.start();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('muestra el recordatorio cuando llega su hora', async () => {
    notes.next([noteWithReminder('a', now + 5 * minute, now - minute)]);

    await vi.advanceTimersByTimeAsync(4 * minute);
    expect(FakeNotification.shown).toEqual([]);

    await vi.advanceTimersByTimeAsync(minute);
    expect(FakeNotification.shown).toEqual(['Nota a']);
  });

  it('entrega una sola vez el recordatorio que venció con la app cerrada', () => {
    localStorage.setItem('geonotas.reminders.lastCheck', String(now - 60 * minute));
    const missed = noteWithReminder('b', now - 10 * minute, now - 120 * minute);

    notes.next([missed]);
    notes.next([missed]);

    expect(FakeNotification.shown).toEqual(['Nota b']);
  });

  it('no avisa de un recordatorio que ya estaba vencido al guardarse', () => {
    localStorage.setItem('geonotas.reminders.lastCheck', String(now - 60 * minute));

    notes.next([noteWithReminder('c', now - 10 * minute, now - 5 * minute)]);

    expect(FakeNotification.shown).toEqual([]);
  });

  it('no muestra el recordatorio cancelado', async () => {
    notes.next([noteWithReminder('d', now + minute, now)]);

    await service.cancel('d');
    await vi.advanceTimersByTimeAsync(2 * minute);

    expect(FakeNotification.shown).toEqual([]);
  });

  it('también avisa dentro de la app cuando está a la vista', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    notes.next([noteWithReminder('e', now + minute, now)]);

    await vi.advanceTimersByTimeAsync(minute);

    expect(FakeNotification.shown).toEqual(['Nota e']);
    expect(toasts.create).toHaveBeenCalledWith(
      expect.objectContaining({ header: 'Recordatorio de GeoNotas', message: 'Nota e' }),
    );
  });

  it('envía una notificación de prueba', async () => {
    expect(await service.sendTest()).toBe(true);
    expect(FakeNotification.shown).toEqual([
      'Las notificaciones funcionan. Así te llegarán tus recordatorios.',
    ]);
  });
});
