import type { Note, NoteFilter } from '../models/note';

export class SearchNotesUseCase {
  /** Filtra las notas por texto y por foto, ubicación o recordatorio. */
  execute(notes: readonly Note[], filter: NoteFilter): Note[] {
    const query = filter.query.trim().toLowerCase();
    return notes.filter(
      (note) =>
        (!query ||
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query)) &&
        (!filter.withPhoto || note.photoPath !== null || note.localPhotoPath !== null) &&
        (!filter.withLocation || note.latitude !== null) &&
        (!filter.withReminder || note.reminderAt !== null),
    );
  }
}
