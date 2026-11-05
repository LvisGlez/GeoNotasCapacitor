import type { NoteRepository } from '../repositories/note.repository';

export class DeleteNoteUseCase {
  /** Recibe el repositorio de notas. */
  constructor(private readonly repository: NoteRepository) {}

  /** Elimina una nota; se borra en el servidor en la siguiente sincronización. */
  execute(id: string): Promise<void> {
    return this.repository.delete(id);
  }
}
