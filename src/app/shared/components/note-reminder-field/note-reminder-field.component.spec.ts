import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import type { PermissionAccess } from '../../../device/permission-access';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteReminderFieldComponent } from './note-reminder-field.component';

describe('NoteReminderFieldComponent', () => {
  const notifications = signal<PermissionAccess>('granted');
  const permissions = {
    notifications,
    enableNotifications: vi.fn(async () => notifications.set('granted')),
  };

  /** Crea el campo con una nota vacía y junta lo que emite. */
  async function render(): Promise<
    [ComponentFixture<NoteReminderFieldComponent>, Partial<Note>[]]
  > {
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: PermissionsService, useValue: permissions },
      ],
    });
    const fixture = TestBed.createComponent(NoteReminderFieldComponent);
    fixture.componentRef.setInput('note', createNote('n1'));
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));
    await fixture.whenStable();
    return [fixture, emitted];
  }

  /** Devuelve el texto visible del campo. */
  function text(fixture: ComponentFixture<NoteReminderFieldComponent>): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  beforeEach(() => {
    notifications.set('granted');
    permissions.enableNotifications.mockClear();
  });

  it('emite la fecha elegida en milisegundos y pide el permiso de notificaciones', async () => {
    const [fixture, emitted] = await render();
    const year = new Date().getFullYear() + 1;

    fixture.componentInstance.setReminder(`${year}-01-02T09:30`);

    expect(emitted).toEqual([{ reminderAt: new Date(year, 0, 2, 9, 30).getTime() }]);
    expect(permissions.enableNotifications).toHaveBeenCalled();
  });

  it('rechaza una fecha pasada', async () => {
    const [fixture, emitted] = await render();

    fixture.componentInstance.setReminder('2020-01-02T09:30');

    expect(emitted).toEqual([]);
    expect(permissions.enableNotifications).not.toHaveBeenCalled();
  });

  it('quita el recordatorio', async () => {
    const [fixture, emitted] = await render();

    fixture.componentInstance.clearReminder();

    expect(emitted).toEqual([{ reminderAt: null }]);
  });

  it('avisa que falta activar las notificaciones y ofrece activarlas', async () => {
    notifications.set('prompt');
    const [fixture] = await render();

    expect(text(fixture)).toContain('Falta activar las notificaciones');
    expect(text(fixture)).toContain('Activar notificaciones');
  });

  it('enlaza a Permisos si las notificaciones están bloqueadas', async () => {
    notifications.set('denied');
    const [fixture] = await render();

    const link = (fixture.nativeElement as HTMLElement).querySelector('a');
    expect(text(fixture)).toContain('Las notificaciones están bloqueadas');
    expect(link?.getAttribute('href')).toBe('/settings');
  });
});
