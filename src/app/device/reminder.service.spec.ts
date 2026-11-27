import type { ActionPerformed } from '@capacitor/local-notifications';
import { describe, expect, it } from 'vitest';
import { createNote, type Note } from '../domain/models/note';
import { noteIdFromAction, planReschedule, toNotificationId } from './reminder.service';

/** Crea una acción de notificación con el extra indicado. */
function action(extra: unknown): ActionPerformed {
  return {
    actionId: 'tap',
    notification: { id: 1, title: 'Recordatorio de GeoNotas', body: 'Nota', extra },
  };
}

describe('noteIdFromAction', () => {
  it('devuelve el id de la nota que viaja en extra.noteId', () => {
    expect(noteIdFromAction(action({ noteId: 'n1' }))).toBe('n1');
  });

  it('devuelve null si la notificación no trae un id válido', () => {
    expect(noteIdFromAction(action(undefined))).toBeNull();
    expect(noteIdFromAction(action({}))).toBeNull();
    expect(noteIdFromAction(action({ noteId: '' }))).toBeNull();
    expect(noteIdFromAction(action({ noteId: 42 }))).toBeNull();
  });
});

describe('toNotificationId', () => {
  it('da siempre el mismo entero positivo para el mismo id', () => {
    const id = toNotificationId('3f1c2a9e-0000-4000-8000-000000000001');
    expect(id).toBe(toNotificationId('3f1c2a9e-0000-4000-8000-000000000001'));
    expect(Number.isInteger(id) && id >= 0).toBe(true);
  });

  it('da ids distintos para notas distintas', () => {
    expect(toNotificationId('n1')).not.toBe(toNotificationId('n2'));
  });
});

describe('planReschedule', () => {
  const NOW = 1_000_000;

  /** Crea una nota con el recordatorio indicado. */
  function note(id: string, reminderAt: number | null, deleted = false): Note {
    return { ...createNote(id), reminderAt, deleted };
  }

  it('programa solo las notas con recordatorio futuro', () => {
    const plan = planReschedule(
      [note('futura', NOW + 1), note('pasada', NOW - 1), note('sin', null), note('ahora', NOW)],
      [],
      NOW,
    );

    expect(plan.toSchedule.map((n) => n.id)).toEqual(['futura']);
  });

  it('no programa notas eliminadas', () => {
    const plan = planReschedule([note('borrada', NOW + 1, true)], [], NOW);

    expect(plan.toSchedule).toEqual([]);
  });

  it('cancela las notificaciones pendientes que ya no corresponden a ninguna nota', () => {
    const vigente = toNotificationId('vigente');
    const quitada = toNotificationId('quitada');
    const huerfana = 12345;

    const plan = planReschedule(
      [note('vigente', NOW + 1), note('quitada', null)],
      [vigente, quitada, huerfana],
      NOW,
    );

    expect(plan.toCancel).toEqual([quitada, huerfana]);
  });
});
