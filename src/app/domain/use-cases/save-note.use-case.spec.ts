import { of, type Observable } from 'rxjs';
import { createNote, type Note, type SyncResult } from '../models/note';
import { NoteRepository } from '../repositories/note.repository';
import { SaveNoteUseCase } from './save-note.use-case';

class FakeNoteRepository extends NoteRepository {
  readonly saved: Note[] = [];

  /** Emite las notas guardadas en memoria. */
  observeAll(): Observable<Note[]> {
    return of(this.saved);
  }

  /** Busca una nota guardada en memoria. */
  getById(id: string): Promise<Note | undefined> {
    return Promise.resolve(this.saved.find((note) => note.id === id));
  }

  /** Guarda la nota en memoria. */
  save(note: Note): Promise<void> {
    this.saved.push(note);
    return Promise.resolve();
  }

  /** No hace nada; el caso de uso probado no elimina. */
  delete(): Promise<void> {
    return Promise.resolve();
  }

  /** No hace nada; el caso de uso probado no sincroniza. */
  sync(): Promise<SyncResult> {
    return Promise.resolve({ pushed: 0, pulled: 0 });
  }
}

describe('SaveNoteUseCase', () => {
  const now = 1_700_000_000_000;
  let repository: FakeNoteRepository;
  let useCase: SaveNoteUseCase;

  beforeEach(() => {
    repository = new FakeNoteRepository();
    useCase = new SaveNoteUseCase(repository, () => now);
  });

  it('guarda la nota con el título limpio, la fecha actual y pendiente de sincronizar', async () => {
    const note = {
      ...createNote('n1', 0),
      title: '  Visita a campo  ',
      syncStatus: 'synced' as const,
    };

    const saved = await useCase.execute(note);

    expect(saved.title).toBe('Visita a campo');
    expect(saved.updatedAt).toBe(now);
    expect(saved.syncStatus).toBe('pending');
    expect(repository.saved).toEqual([saved]);
  });

  it('rechaza una nota sin título y no la guarda', async () => {
    await expect(useCase.execute({ ...createNote('n2'), title: '   ' })).rejects.toThrow(
      'La nota necesita un título.',
    );
    expect(repository.saved).toHaveLength(0);
  });

  it('rechaza un título hecho solo de signos y no la guarda', async () => {
    await expect(useCase.execute({ ...createNote('n3'), title: ' >>>' })).rejects.toThrow(
      'El título no puede llevar los signos < ni >.',
    );
    expect(repository.saved).toHaveLength(0);
  });
});
