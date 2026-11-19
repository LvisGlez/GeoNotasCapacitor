import { createNote, type Note } from '../models/note';
import { ClassifyRemindersUseCase } from './classify-reminders.use-case';

describe('ClassifyRemindersUseCase', () => {
  const now = 1_700_000_000_000;
  const hour = 3_600_000;

  /** Crea una nota con el recordatorio indicado. */
  function note(id: string, reminderAt: number | null): Note {
    return { ...createNote(id), title: id, reminderAt };
  }

  it('separa próximos y vencidos, y deja fuera las notas sin recordatorio', () => {
    const { upcoming, overdue } = new ClassifyRemindersUseCase().execute(
      [
        note('lejano', now + 5 * hour),
        note('vencido-viejo', now - 5 * hour),
        note('sin-recordatorio', null),
        note('cercano', now + hour),
        note('vencido-reciente', now - hour),
        note('justo-ahora', now),
      ],
      now,
    );

    expect(upcoming.map((n) => n.id)).toEqual(['cercano', 'lejano']);
    expect(overdue.map((n) => n.id)).toEqual(['justo-ahora', 'vencido-reciente', 'vencido-viejo']);
  });
});
