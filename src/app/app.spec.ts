import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { ReminderService } from './device/reminder.service';

class FakeReminderService {
  handler: ((noteId: string) => void) | null = null;

  /** Guarda el handler para simular el toque de una notificación. */
  onNotificationTap(handler: (noteId: string) => void): Promise<void> {
    this.handler = handler;
    return Promise.resolve();
  }
}

describe('App', () => {
  let reminders: FakeReminderService;

  beforeEach(async () => {
    reminders = new FakeReminderService();

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: ReminderService, useValue: reminders },
      ],
    }).compileComponents();
  });

  it('abre el detalle de la nota al tocar su recordatorio', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    TestBed.createComponent(App);
    reminders.handler?.('n1');

    expect(navigate).toHaveBeenCalledWith(['/notes', 'n1']);
  });
});
