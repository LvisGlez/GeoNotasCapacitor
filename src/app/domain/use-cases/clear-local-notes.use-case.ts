import type { NoteRepository } from '../repositories/note.repository';

export class ClearLocalNotesUseCase {
  /** Recibe el repositorio de notas. */
  constructor(private readonly repository: NoteRepository) {}

  /** Borra los datos locales para que otra cuenta en el mismo teléfono no los vea. */
  execute(): Promise<void> {
    return this.repository.clearLocal();
  }
}
