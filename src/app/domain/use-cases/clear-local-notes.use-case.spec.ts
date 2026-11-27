import { describe, expect, it, vi } from 'vitest';
import type { NoteRepository } from '../repositories/note.repository';
import { ClearLocalNotesUseCase } from './clear-local-notes.use-case';

describe('ClearLocalNotesUseCase', () => {
  it('pide al repositorio borrar los datos locales', async () => {
    const clearLocal = vi.fn(() => Promise.resolve());
    const useCase = new ClearLocalNotesUseCase({ clearLocal } as unknown as NoteRepository);

    await useCase.execute();

    expect(clearLocal).toHaveBeenCalledTimes(1);
  });
});
