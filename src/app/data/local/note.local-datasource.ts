import { Injectable, inject } from '@angular/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { liveQuery } from 'dexie';
import { from, type Observable } from 'rxjs';
import type { Note } from '../../domain/models/note';
import { GeoNotasDb } from './geonotas-db';

@Injectable({ providedIn: 'root' })
export class NoteLocalDataSource {
  private readonly db = inject(GeoNotasDb);

  /** Observer: emite las notas visibles cada vez que cambia la tabla (liveQuery). */
  observeAll(): Observable<Note[]> {
    return from(
      liveQuery(() =>
        this.db.notes
          .orderBy('updatedAt')
          .reverse()
          .filter((note) => !note.deleted)
          .toArray(),
      ),
    );
  }

  /** Busca una nota por id. */
  getById(id: string): Promise<Note | undefined> {
    return this.db.notes.get(id);
  }

  /** Inserta o reemplaza una nota. */
  async put(note: Note): Promise<void> {
    await this.db.notes.put(note);
  }

  /** Marca una nota como eliminada y pendiente de sincronizar. */
  async markDeleted(id: string, now: number): Promise<void> {
    await this.db.notes.update(id, { deleted: true, updatedAt: now, syncStatus: 'pending' });
  }

  /** Devuelve las notas con cambios sin sincronizar. */
  getPending(): Promise<Note[]> {
    return this.db.notes.where('syncStatus').equals('pending').toArray();
  }

  /** Marca la nota como sincronizada si no cambió mientras se subía. */
  async markSynced(note: Note, photoPath: string | null): Promise<void> {
    await this.db.notes
      .where('id')
      .equals(note.id)
      .and((current) => current.updatedAt === note.updatedAt)
      .modify({ syncStatus: 'synced', photoPath });
  }

  /** Aplica las notas del servidor sin pisar cambios locales pendientes o más recientes. */
  async mergeRemote(notes: Note[]): Promise<void> {
    await this.db.transaction('rw', this.db.notes, async () => {
      for (const remote of notes) {
        const local = await this.db.notes.get(remote.id);
        if (local && (local.syncStatus === 'pending' || local.updatedAt >= remote.updatedAt)) {
          continue;
        }
        await this.db.notes.put({ ...remote, localPhotoPath: local?.localPhotoPath ?? null });
      }
    });
  }

  /** Vacía la tabla de notas y borra la carpeta de fotos del dispositivo. */
  async clear(): Promise<void> {
    await this.db.notes.clear();
    try {
      await Filesystem.rmdir({ path: 'photos', directory: Directory.Data, recursive: true });
    } catch {
      // La carpeta no existe si el usuario nunca tomó una foto.
    }
  }

  /** Lee una foto guardada en el dispositivo para subirla a Storage. */
  async readPhoto(path: string): Promise<Blob> {
    const { data } = await Filesystem.readFile({ path, directory: Directory.Data });
    if (data instanceof Blob) return data;
    return (await fetch(`data:image/jpeg;base64,${data}`)).blob();
  }
}
