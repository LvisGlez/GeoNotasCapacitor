import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth/auth.service';
import { NetworkService } from '../../../core/network/network.service';
import { ReminderService } from '../../../device/reminder.service';
import type { Note, NoteFilter } from '../../../domain/models/note';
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

  readonly notes = toSignal(inject(ObserveNotesUseCase).execute(), { initialValue: [] });
  readonly filter = signal<NoteFilter>({ query: '' });
  readonly visibleNotes = computed(() => this.searchNotes.execute(this.notes(), this.filter()));
  readonly isOnline = this.network.isOnline;
  readonly syncing = signal(false);
  readonly lastError = signal<string | null>(null);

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

  /** Guarda la nota y programa o cancela su recordatorio. */
  async save(note: Note): Promise<Note> {
    const saved = await this.saveNote.execute(note);
    if (saved.reminderAt !== null && saved.reminderAt > Date.now()) {
      await this.reminders.schedule(saved, saved.reminderAt);
    } else {
      await this.reminders.cancel(saved.id);
    }
    return saved;
  }

  /** Elimina la nota y cancela su recordatorio. */
  async remove(id: string): Promise<void> {
    await this.reminders.cancel(id);
    await this.deleteNote.execute(id);
  }

  /** Sincroniza con Supabase si hay conexión y no hay otra sincronización en curso. */
  async sync(): Promise<void> {
    if (this.syncing() || !this.network.isOnline()) return;
    this.syncing.set(true);
    this.lastError.set(null);
    try {
      await this.syncNotes.execute();
    } catch (error) {
      this.lastError.set(error instanceof Error ? error.message : String(error));
    } finally {
      this.syncing.set(false);
    }
  }
}
