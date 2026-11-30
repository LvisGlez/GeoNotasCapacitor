import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NetworkService } from '../../../core/network/network.service';
import { ReminderService } from '../../../device/reminder.service';
import type { Note, NoteFilter } from '../../../domain/models/note';
import { ClearLocalNotesUseCase } from '../../../domain/use-cases/clear-local-notes.use-case';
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
  private readonly clearLocalNotes = inject(ClearLocalNotesUseCase);
  private readonly searchNotes = inject(SearchNotesUseCase);
  private readonly reminders = inject(ReminderService);
  private readonly network = inject(NetworkService);
  private readonly auth = inject(AuthService);

  private readonly observeNotes = inject(ObserveNotesUseCase);

  readonly notes = toSignal(this.observeNotes.execute(), { initialValue: [] });
  readonly filter = signal<NoteFilter>({ query: '' });
  readonly visibleNotes = computed(() => this.searchNotes.execute(this.notes(), this.filter()));
  readonly isOnline = this.network.isOnline;
  readonly syncing = signal(false);
  readonly lastError = signal<string | null>(null);

  private resyncRequested = false;

  /** Sincroniza sola al recuperar la conexión con la sesión iniciada y al volver a la app. */
  constructor() {
    effect(() => {
      if (this.network.isOnline() && this.auth.isAuthenticated()) {
        untracked(() => void this.sync());
      }
    });

    const onVisible = () => {
      if (document.visibilityState === 'visible') this.requestSync();
    };
    document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', onVisible));
  }

  /** Busca una nota por id en el estado actual. */
  findById(id: string): Note | undefined {
    return this.notes().find((note) => note.id === id);
  }

  /** Cambia los criterios de búsqueda y filtrado. */
  updateFilter(changes: Partial<NoteFilter>): void {
    this.filter.update((current) => ({ ...current, ...changes }));
  }

  /** Guarda la nota, programa o cancela su recordatorio y la sube en segundo plano. */
  async save(note: Note): Promise<Note> {
    const saved = await this.saveNote.execute(note);
    if (saved.reminderAt !== null && saved.reminderAt > Date.now()) {
      await this.reminders.schedule(saved, saved.reminderAt);
    } else {
      await this.reminders.cancel(saved.id);
    }
    this.requestSync();
    return saved;
  }

  /** Elimina la nota, cancela su recordatorio y sube el borrado en segundo plano. */
  async remove(id: string): Promise<void> {
    await this.reminders.cancel(id);
    await this.deleteNote.execute(id);
    this.requestSync();
  }

  /** Pide una sincronización en segundo plano; si ya hay una en curso, repite al terminar. */
  requestSync(): void {
    if (!this.network.isOnline() || !this.auth.isAuthenticated()) return;
    if (this.syncing()) {
      this.resyncRequested = true;
      return;
    }
    void this.sync();
  }

  /** Sincroniza con Supabase si hay conexión y luego reprograma los recordatorios. */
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
    await this.rescheduleReminders();
    if (this.resyncRequested) {
      this.resyncRequested = false;
      await this.sync();
    }
  }

  /** Indica si quedan notas con cambios sin subir al servidor. */
  async hasPendingChanges(): Promise<boolean> {
    const notes = await firstValueFrom(this.observeNotes.execute());
    return notes.some((note) => note.syncStatus === 'pending');
  }

  /** Borra las notas, fotos y recordatorios del dispositivo y reinicia los filtros. */
  async clearLocalData(): Promise<void> {
    await this.clearLocalNotes.execute();
    await this.reminders.rescheduleAll([]);
    this.filter.set({ query: '' });
    this.lastError.set(null);
  }

  /** Reprograma los recordatorios con las notas recién sincronizadas, sin romper la sincronización. */
  private async rescheduleReminders(): Promise<void> {
    try {
      const notes = await firstValueFrom(this.observeNotes.execute());
      await this.reminders.rescheduleAll(notes);
    } catch (error) {
      console.warn('No se pudieron reprogramar los recordatorios', error);
    }
  }
}
