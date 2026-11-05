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

  /** Sube las notas pendientes y descarga las del servidor. */
  async sync(): Promise<SyncResult> {
    const userId = this.auth.requireUserId();
    const pending = await this.local.getPending();
    for (const note of pending) {
      await this.push(note, userId);
    }
    const remoteNotes = (await this.remote.fetchAll()).map(noteFromDto);
    await this.local.mergeRemote(remoteNotes);
    return { pushed: pending.length, pulled: remoteNotes.length };
  }

  /** Sube una nota pendiente y su foto, y la marca como sincronizada. */
  private async push(note: Note, userId: string): Promise<void> {
    let photoPath = note.photoPath;
    if (note.localPhotoPath && !photoPath) {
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
