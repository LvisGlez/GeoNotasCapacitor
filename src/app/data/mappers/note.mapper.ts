import type { Note } from '../../domain/models/note';
import type { NoteDto } from '../remote/note.dto';

/** Convierte una nota del dominio en una fila de la tabla notes. */
export function noteToDto(note: Note, userId: string): NoteDto {
  return {
    id: note.id,
    user_id: userId,
    title: note.title,
    content: note.content,
    photo_path: note.photoPath,
    latitude: note.latitude,
    longitude: note.longitude,
    reminder_at: note.reminderAt,
    updated_at: note.updatedAt,
    deleted: note.deleted,
  };
}

/** Convierte una fila de la tabla notes en una nota del dominio ya sincronizada. */
export function noteFromDto(dto: NoteDto): Note {
  return {
    id: dto.id,
    userId: dto.user_id,
    title: dto.title,
    content: dto.content,
    photoPath: dto.photo_path,
    localPhotoPath: null,
    latitude: dto.latitude,
    longitude: dto.longitude,
    reminderAt: dto.reminder_at === null ? null : Number(dto.reminder_at),
    updatedAt: Number(dto.updated_at),
    deleted: dto.deleted,
    syncStatus: 'synced',
  };
}
