import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import { NetworkService } from '../../../core/network/network.service';
import { ClockService } from '../../../core/time/clock.service';
import { ReminderService } from '../../../device/reminder.service';
import type { Note, NoteFilter } from '../../../domain/models/note';
import { ClassifyRemindersUseCase } from '../../../domain/use-cases/classify-reminders.use-case';
import { DeleteNoteUseCase } from '../../../domain/use-cases/delete-note.use-case';
import { ObserveNotesUseCase } from '../../../domain/use-cases/observe-notes.use-case';
import { SaveNoteUseCase } from '../../../domain/use-cases/save-note.use-case';
import { SearchNotesUseCase } from '../../../domain/use-cases/search-notes.use-case';
import { SyncNotesUseCase } from '../../../domain/use-cases/sync-notes.use-case';

/** ViewModel de las páginas de notas: expone el estado como signals. */
@Injectable()
export class NotesStore {
  private readonly saveNote = inject(SaveNoteUseCase);
  private readonly deleteNote = inject(DeleteNoteUseCase);
  private readonly syncNotes = inject(SyncNotesUseCase);
  private readonly searchNotes = inject(SearchNotesUseCase);
  private readonly reminders = inject(ReminderService);
  private readonly network = inject(NetworkService);
  private readonly auth = inject(AuthService);
  private readonly clock = inject(ClockService);
  private readonly classifyReminders = inject(ClassifyRemindersUseCase);

  readonly notes = toSignal(inject(ObserveNotesUseCase).execute(), { initialValue: [] });
  readonly filter = signal<NoteFilter>({ query: '' });
  readonly onlyOverdue = signal(false);
  readonly reminderGroups = computed(() =>
    this.classifyReminders.execute(this.notes(), this.clock.now()),
  );
  readonly visibleNotes = computed(() => {
    const notes = this.searchNotes.execute(this.notes(), this.filter());
    if (!this.onlyOverdue()) return notes;
    const overdue = new Set(this.reminderGroups().overdue.map((note) => note.id));
    return notes.filter((note) => overdue.has(note.id));
  });
  readonly hasActiveFilters = computed(() => {
    const { withPhoto, withLocation, withReminder } = this.filter();
    return Boolean(withPhoto || withLocation || withReminder || this.onlyOverdue());
  });
  readonly isOnline = this.network.isOnline;
  readonly syncing = signal(false);
  readonly lastError = signal<string | null>(null);
  private resyncRequested = false;

  /** Sincroniza automáticamente al recuperar la conexión con la sesión iniciada. */
  constructor() {
    effect(() => {
      if (this.network.isOnline() && this.auth.isAuthenticated()) {
        untracked(() => void this.sync());
      }
    });
  }

  /** Busca una nota por id en el estado actual. */
  findById(id: string): Note | undefined {
    return this.notes().find((note) => note.id === id);
  }

  /** Cambia los criterios de búsqueda y filtrado. */
  updateFilter(changes: Partial<NoteFilter>): void {
    this.filter.update((current) => ({ ...current, ...changes }));
  }

  /** Quita los filtros de foto, ubicación y recordatorio, y conserva la búsqueda. */
  clearFilters(): void {
    this.filter.update(({ query }) => ({ query }));
    this.onlyOverdue.set(false);
  }

  /** Mueve el recordatorio de una nota a otra hora. */
  async snooze(note: Note, at: number): Promise<void> {
    await this.save({ ...note, reminderAt: at });
  }

  /** Da por atendido el recordatorio y lo quita de la nota. */
  async completeReminder(note: Note): Promise<void> {
    await this.save({ ...note, reminderAt: null });
  }

  /** Guarda la nota, programa o cancela su recordatorio y la sube si hay conexión. */
  async save(note: Note): Promise<Note> {
    const saved = await this.saveNote.execute(note);
    if (saved.reminderAt !== null && saved.reminderAt > Date.now()) {
      await this.reminders.schedule(saved, saved.reminderAt);
    } else {
      await this.reminders.cancel(saved.id);
    }
    void this.sync();
    return saved;
  }

  /** Elimina la nota, cancela su recordatorio y sube el cambio si hay conexión. */
  async remove(id: string): Promise<void> {
    await this.reminders.cancel(id);
    await this.deleteNote.execute(id);
    void this.sync();
  }

  /** Sincroniza con Supabase si hay conexión; si ya hay una en curso, la repite al terminar. */
  async sync(): Promise<void> {
    if (!this.network.isOnline()) return;
    if (this.syncing()) {
      this.resyncRequested = true;
      return;
    }
    this.syncing.set(true);
    this.lastError.set(null);
    try {
      await this.syncNotes.execute();
    } catch (error) {
      this.lastError.set(errorMessage(error));
    } finally {
      this.syncing.set(false);
    }
    if (this.resyncRequested) {
      this.resyncRequested = false;
      await this.sync();
    }
  }
}

/** Obtiene el texto de un error, también de los objetos de error de Supabase. */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === 'string' ? message : String(error);
}
