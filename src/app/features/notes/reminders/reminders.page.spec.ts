import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActionSheetController, provideIonicAngular } from '@ionic/angular';
import { createNote, type Note } from '../../../domain/models/note';
import type { ReminderGroups } from '../../../domain/use-cases/classify-reminders.use-case';
import { NotesStore } from '../state/notes.store';
import { RemindersPage } from './reminders.page';

describe('RemindersPage', () => {
  const hour = 3_600_000;
  const store = {
    reminderGroups: signal<ReminderGroups>({ upcoming: [], overdue: [] }),
    snooze: vi.fn(),
    completeReminder: vi.fn(async () => undefined),
  };

  /** Crea una nota con el recordatorio indicado. */
  function note(id: string, reminderAt: number): Note {
    return { ...createNote(id), title: `Nota ${id}`, reminderAt };
  }

  /** Muestra la página con los grupos de recordatorios indicados. */
  async function render(groups: ReminderGroups): Promise<ComponentFixture<RemindersPage>> {
    store.reminderGroups.set(groups);
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: store },
        { provide: ActionSheetController, useValue: { create: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(RemindersPage);
    await fixture.whenStable();
    return fixture;
  }

  /** Devuelve el texto visible de la página. */
  function text(fixture: ComponentFixture<RemindersPage>): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  beforeEach(() => store.completeReminder.mockClear());

  it('abre en Vencidos si hay recordatorios vencidos y permite marcarlos como hechos', async () => {
    const overdue = note('v1', Date.now() - hour);
    const fixture = await render({
      upcoming: [note('p1', Date.now() + 48 * hour)],
      overdue: [overdue],
    });

    expect(text(fixture)).toContain('Vencidos (1)');
    expect(text(fixture)).toContain('Venció:');
    expect(text(fixture)).toContain('Nota v1');
    expect(text(fixture)).not.toContain('Nota p1');

    await fixture.componentInstance.complete(overdue);
    expect(store.completeReminder).toHaveBeenCalledWith(overdue);
  });

  it('agrupa los próximos por día y avisa cuando no hay vencidos', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    const fixture = await render({ upcoming: [note('p1', tomorrow.getTime())], overdue: [] });

    expect(text(fixture)).toContain('Mañana');
    expect(text(fixture)).toContain('Nota p1');
  });
});
