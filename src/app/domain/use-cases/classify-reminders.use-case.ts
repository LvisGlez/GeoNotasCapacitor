import type { Note } from '../models/note';

export interface ReminderGroups {
  upcoming: Note[];
  overdue: Note[];
}

export class ClassifyRemindersUseCase {
  /** Separa las notas con recordatorio en próximos (del más cercano) y vencidos (del más reciente). */
  execute(notes: readonly Note[], now: number): ReminderGroups {
    const withReminder = notes.filter(
      (note): note is Note & { reminderAt: number } => note.reminderAt !== null,
    );
    return {
      upcoming: withReminder
        .filter((note) => note.reminderAt > now)
        .sort((a, b) => a.reminderAt - b.reminderAt),
      overdue: withReminder
        .filter((note) => note.reminderAt <= now)
        .sort((a, b) => b.reminderAt - a.reminderAt),
    };
  }
}
