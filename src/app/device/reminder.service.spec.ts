import type { ActionPerformed } from '@capacitor/local-notifications';
import { describe, expect, it } from 'vitest';
import { noteIdFromAction } from './reminder.service';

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
