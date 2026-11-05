import type { SyncResult } from '../models/note';
import type { NoteRepository } from '../repositories/note.repository';

export class SyncNotesUseCase {
  /** Recibe el repositorio de notas. */
  constructor(private readonly repository: NoteRepository) {}

  /** Sube los cambios locales pendientes y descarga los del servidor. */
  execute(): Promise<SyncResult> {
    return this.repository.sync();
  }
}
