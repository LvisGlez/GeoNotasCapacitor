import type { Observable } from 'rxjs';
import type { Note } from '../models/note';
import type { NoteRepository } from '../repositories/note.repository';

export class ObserveNotesUseCase {
  /** Recibe el repositorio de notas. */
  constructor(private readonly repository: NoteRepository) {}

  /** Emite la lista de notas cada vez que cambia la base local. */
  execute(): Observable<Note[]> {
    return this.repository.observeAll();
  }
}
