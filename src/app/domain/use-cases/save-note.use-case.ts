import type { Note } from '../models/note';
import type { NoteRepository } from '../repositories/note.repository';

export class SaveNoteUseCase {
  /** Recibe el repositorio de notas y el reloj a usar. */
  constructor(
    private readonly repository: NoteRepository,
    private readonly now: () => number = Date.now,
  ) {}

  /** Valida la nota, la marca como pendiente de sincronizar y la guarda. */
  async execute(note: Note): Promise<Note> {
    const title = note.title.trim();
    if (!title) throw new Error('La nota necesita un título.');
    const saved: Note = { ...note, title, updatedAt: this.now(), syncStatus: 'pending' };
    await this.repository.save(saved);
    return saved;
  }
}
