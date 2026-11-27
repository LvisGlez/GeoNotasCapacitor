import type { Observable } from 'rxjs';
import type { Note, SyncResult } from '../models/note';

/** Repository: contrato de acceso a notas; la implementación vive en la capa data. */
export abstract class NoteRepository {
  /** Observa las notas no eliminadas, de la más reciente a la más antigua. */
  abstract observeAll(): Observable<Note[]>;

  /** Obtiene una nota por su id. */
  abstract getById(id: string): Promise<Note | undefined>;

  /** Guarda una nota en el dispositivo. */
  abstract save(note: Note): Promise<void>;

  /** Marca una nota como eliminada. */
  abstract delete(id: string): Promise<void>;

  /** Sincroniza las notas del dispositivo con el servidor. */
  abstract sync(): Promise<SyncResult>;

  /** Borra las notas y fotos guardadas en el dispositivo. */
  abstract clearLocal(): Promise<void>;
}
