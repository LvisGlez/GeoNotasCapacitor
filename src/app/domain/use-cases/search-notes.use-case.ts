import type { Note, NoteFilter } from '../models/note';

export class SearchNotesUseCase {
  /** Filtra las notas por texto, sin distinguir acentos ni mayúsculas, y por foto, ubicación o recordatorio. */
  execute(notes: readonly Note[], filter: NoteFilter): Note[] {
    const query = this.normalize(filter.query.trim());
    return notes.filter(
      (note) =>
        (!query ||
          this.normalize(note.title).includes(query) ||
          this.normalize(note.content).includes(query)) &&
        (!filter.withPhoto || note.photoPath !== null || note.localPhotoPath !== null) &&
        (!filter.withLocation || note.latitude !== null) &&
        (!filter.withReminder || note.reminderAt !== null),
    );
  }

  /** Quita acentos y diéresis y pasa a minúsculas para comparar textos. */
  private normalize(text: string): string {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  }
}
