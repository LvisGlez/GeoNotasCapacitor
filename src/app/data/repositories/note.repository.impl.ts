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

  /** Sube las notas pendientes y descarga las del servidor; una nota que falle no detiene a las demás. */
  async sync(): Promise<SyncResult> {
    const userId = this.auth.requireUserId();
    const pending = await this.local.getPending();
    const failures: string[] = [];
    for (const note of pending) {
      try {
        await this.push(note, userId);
      } catch (error) {
        failures.push(`No se pudo subir "${note.title || 'Sin título'}": ${errorMessage(error)}`);
      }
    }
    const remoteNotes = (await this.remote.fetchAll()).map(noteFromDto);
    await this.local.mergeRemote(remoteNotes);
    if (failures.length > 0) throw new Error(failures.join(' '));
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
      try {
        await this.remote.insert(dto);
      } catch (error) {
        if (!isDuplicateKey(error)) throw error;
        await this.resolveExistingId({ ...note, photoPath }, userId);
        return;
      }
    }
    await this.local.markSynced(note, photoPath);
  }

  /**
   * El id ya existe en el servidor aunque no se pudo actualizar. Puede que otra pestaña la subiera al
   * mismo tiempo, que falte la política de UPDATE en Supabase, o que la nota sea de otra cuenta que
   * usó este dispositivo; en ese caso se sube como copia de la cuenta actual para no perderla.
   */
  private async resolveExistingId(note: Note, userId: string): Promise<void> {
    if (await this.remote.update(noteToDto(note, userId))) {
      await this.local.markSynced(note, note.photoPath);
      return;
    }
    if (await this.remote.exists(note.id)) {
      throw new Error(
        'Supabase no deja actualizar la nota. Falta la política de UPDATE: ejecuta supabase/schema.sql.',
      );
    }
    if (note.deleted) {
      await this.local.markSynced(note, note.photoPath);
      return;
    }
    const copy: Note = { ...note, id: crypto.randomUUID(), userId };
    await this.local.replace(note.id, copy);
    await this.push(copy, userId);
  }
}

/** Indica si Supabase rechazó la inserción porque el id ya existe. */
function isDuplicateKey(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  return code === '23505' || (typeof message === 'string' && /duplicate key/i.test(message));
}

/** Obtiene el texto de un error, también de los objetos de error de Supabase. */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' ? message : String(error);
}
