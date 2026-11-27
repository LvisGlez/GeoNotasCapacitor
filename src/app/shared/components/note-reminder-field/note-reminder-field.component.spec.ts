import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteReminderFieldComponent } from './note-reminder-field.component';

const NOW = new Date(2026, 10, 27, 12, 0).getTime();

describe('NoteReminderFieldComponent', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);

    await TestBed.configureTestingModule({
      imports: [NoteReminderFieldComponent],
      providers: [provideIonicAngular()],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Crea el componente con la nota indicada. */
  function render(note: Note): ComponentFixture<NoteReminderFieldComponent> {
    const fixture = TestBed.createComponent(NoteReminderFieldComponent);
    fixture.componentRef.setInput('note', note);
    fixture.detectChanges();
    return fixture;
  }

  /** Registra todo lo que emite el componente. */
  function collect(fixture: ComponentFixture<NoteReminderFieldComponent>): Partial<Note>[] {
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));
    return emitted;
  }

  /** Devuelve los textos de los botones visibles. */
  function buttonLabels(fixture: ComponentFixture<NoteReminderFieldComponent>): string[] {
    const element = fixture.nativeElement as HTMLElement;
    return Array.from(element.querySelectorAll('ion-button')).map(
      (button) => button.textContent?.trim() ?? '',
    );
  }

  it('muestra Programar recordatorio si la nota no tiene recordatorio', () => {
    const fixture = render(createNote('n1'));

    expect(buttonLabels(fixture)).toEqual(['Programar recordatorio']);
  });

  it('muestra la fecha y los botones Cambiar y Quitar si hay recordatorio', () => {
    const at = new Date(2026, 10, 28, 9, 30).getTime();
    const fixture = render({ ...createNote('n1'), reminderAt: at });

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('28/11/2026 09:30');
    expect(buttonLabels(fixture)).toEqual(['Cambiar', 'Quitar']);
  });

  it('marca como vencido un recordatorio pasado', () => {
    const fixture = render({ ...createNote('n1'), reminderAt: NOW - 1000 });

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('(vencido)');
  });

  it('abre el selector con la fecha mínima en el momento actual', () => {
    const fixture = render(createNote('n1'));

    fixture.componentInstance.startEditing();
    fixture.detectChanges();

    const datetime = (fixture.nativeElement as HTMLElement).querySelector('ion-datetime');
    expect(datetime).not.toBeNull();
    expect(fixture.componentInstance.minDate()).toBe('2026-11-27T12:00');
  });

  it('emite reminderAt en milisegundos al elegir una fecha futura', () => {
    const fixture = render(createNote('n1'));
    const emitted = collect(fixture);
    fixture.componentInstance.startEditing();

    fixture.componentInstance.setReminder('2026-11-28T09:30');

    expect(emitted).toEqual([{ reminderAt: new Date(2026, 10, 28, 9, 30).getTime() }]);
    expect(fixture.componentInstance.editing()).toBe(false);
  });

  it('no emite y muestra un error si la fecha ya pasó', () => {
    const fixture = render(createNote('n1'));
    const emitted = collect(fixture);

    fixture.componentInstance.setReminder('2026-11-27T11:00');
    fixture.detectChanges();

    expect(emitted).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Elige una fecha y hora futuras.',
    );
  });

  it('ignora valores vacíos del selector', () => {
    const fixture = render(createNote('n1'));
    const emitted = collect(fixture);

    fixture.componentInstance.setReminder(null);
    fixture.componentInstance.setReminder(undefined);

    expect(emitted).toEqual([]);
  });

  it('emite reminderAt null al quitar el recordatorio', () => {
    const fixture = render({ ...createNote('n1'), reminderAt: NOW + 60_000 });
    const emitted = collect(fixture);

    fixture.componentInstance.clearReminder();

    expect(emitted).toEqual([{ reminderAt: null }]);
  });
});
