import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import type { Note, SyncResult } from '../../domain/models/note';
import { NoteRepository } from '../../domain/repositories/note.repository';
import { NoteLocalDataSource } from '../local/note.local-datasource';
import { noteFromDto, noteToDto } from '../mappers/note.mapper';
import { NoteRemoteDataSource } from '../remote/note.remote-datasource';
import { PhotoStorageDataSource } from '../remote/photo.storage-datasource';

/** Repository: Dexie es la fuente de verdad local y Supabase el respaldo remoto. */
@Injectable()
export class NoteRepositoryImpl extends NoteRepository {
  private readonly local = inject(NoteLocalDataSource);
  private readonly remote = inject(NoteRemoteDataSource);
  private readonly photos = inject(PhotoStorageDataSource);
  private readonly auth = inject(AuthService);

  /** Observa las notas desde la base local. */
  observeAll(): Observable<Note[]> {
    return this.local.observeAll();
  }

  /** Obtiene una nota de la base local. */
  getById(id: string): Promise<Note | undefined> {
    return this.local.getById(id);
  }

  /** Guarda la nota en el dispositivo asociándola al usuario actual. */
  save(note: Note): Promise<void> {
    return this.local.put({ ...note, userId: note.userId ?? this.auth.user()?.id ?? null });
  }

  /** Marca la nota como eliminada en el dispositivo. */
  delete(id: string): Promise<void> {
    return this.local.markDeleted(id, Date.now());
  }

  /** Borra las notas y fotos del dispositivo. */
  clearLocal(): Promise<void> {
    return this.local.clear();
  }

  /** Sube las notas pendientes una por una, descarga las del servidor y avisa si alguna falló. */
  async sync(): Promise<SyncResult> {
    const userId = this.auth.requireUserId();
    const pending = await this.local.getPending();
    let pushed = 0;
    let failed = 0;
    for (const note of pending) {
      try {
        await this.push(note, userId);
        pushed++;
      } catch (error) {
        failed++;
        console.warn(`No se pudo subir la nota ${note.id}`, error);
      }
    }
    const remoteNotes = (await this.remote.fetchAll()).map(noteFromDto);
    await this.local.mergeRemote(remoteNotes);
    if (failed > 0) throw new Error(syncFailureMessage(failed));
    return { pushed, pulled: remoteNotes.length };
  }

  /** Sube una nota pendiente con su foto, o borra la foto si la nota se eliminó, y la marca como sincronizada. */
  private async push(note: Note, userId: string): Promise<void> {
    let photoPath = note.photoPath;
    if (note.deleted) {
      if (photoPath) await this.photos.remove(photoPath);
      photoPath = null;
    } else if (note.localPhotoPath && !photoPath) {
      photoPath = this.photos.buildPath(userId, note.id);
      await this.photos.upload(photoPath, await this.local.readPhoto(note.localPhotoPath));
    }
    const dto = noteToDto({ ...note, photoPath }, userId);
    if (!(await this.remote.update(dto))) {
      await this.remote.insert(dto);
    }
    await this.local.markSynced(note, photoPath);
  }
}

/** Arma el mensaje de error con el número de notas que no se pudieron subir. */
export function syncFailureMessage(failed: number): string {
  return failed === 1
    ? '1 nota no se pudo sincronizar. Se reintentará más tarde.'
    : `${failed} notas no se pudieron sincronizar. Se reintentará más tarde.`;
}
