import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { NetworkService } from '../../../core/network/network.service';
import { ReminderService } from '../../../device/reminder.service';
import { createNote, type Note, type SyncResult } from '../../../domain/models/note';
import { ClearLocalNotesUseCase } from '../../../domain/use-cases/clear-local-notes.use-case';
import { DeleteNoteUseCase } from '../../../domain/use-cases/delete-note.use-case';
import { ObserveNotesUseCase } from '../../../domain/use-cases/observe-notes.use-case';
import { SaveNoteUseCase } from '../../../domain/use-cases/save-note.use-case';
import { SearchNotesUseCase } from '../../../domain/use-cases/search-notes.use-case';
import { SyncNotesUseCase } from '../../../domain/use-cases/sync-notes.use-case';
import { NotesStore } from './notes.store';

class FakeReminderService {
  readonly schedule = vi.fn(() => Promise.resolve(true));
  readonly cancel = vi.fn(() => Promise.resolve());
  readonly rescheduleAll = vi.fn<(notes: Note[]) => Promise<void>>(() => Promise.resolve());
}

describe('NotesStore.sync', () => {
  let localNotes: BehaviorSubject<Note[]>;
  let syncExecute: ReturnType<typeof vi.fn<() => Promise<SyncResult>>>;
  let reminders: FakeReminderService;
  let online: ReturnType<typeof signal<boolean>>;
  let clearExecute: ReturnType<typeof vi.fn<() => Promise<void>>>;

  beforeEach(() => {
    localNotes = new BehaviorSubject<Note[]>([]);
    syncExecute = vi.fn<() => Promise<SyncResult>>();
    reminders = new FakeReminderService();
    online = signal(false);
    clearExecute = vi.fn<() => Promise<void>>(() => Promise.resolve());

    TestBed.configureTestingModule({
      providers: [
        NotesStore,
        { provide: ObserveNotesUseCase, useValue: { execute: () => localNotes.asObservable() } },
        { provide: SyncNotesUseCase, useValue: { execute: syncExecute } },
        { provide: ClearLocalNotesUseCase, useValue: { execute: clearExecute } },
        { provide: SaveNoteUseCase, useValue: { execute: vi.fn() } },
        { provide: DeleteNoteUseCase, useValue: { execute: vi.fn() } },
        { provide: SearchNotesUseCase, useValue: { execute: (notes: Note[]) => notes } },
        { provide: ReminderService, useValue: reminders },
        { provide: NetworkService, useValue: { isOnline: online } },
        { provide: AuthService, useValue: { isAuthenticated: signal(false) } },
      ],
    });
  });

  it('reprograma los recordatorios con las notas que dejó la sincronización', async () => {
    const remote = { ...createNote('remota'), reminderAt: Date.now() + 60_000 };
    syncExecute.mockImplementation(() => {
      localNotes.next([remote]);
      return Promise.resolve({ pushed: 0, pulled: 1 });
    });
    const store = TestBed.inject(NotesStore);
    online.set(true);

    await store.sync();

    expect(reminders.rescheduleAll).toHaveBeenCalledWith([remote]);
  });

  it('reprograma aunque la sincronización falle y conserva el error', async () => {
    const local = { ...createNote('local'), reminderAt: Date.now() + 60_000 };
    localNotes.next([local]);
    syncExecute.mockRejectedValue(new Error('1 nota no se pudo subir'));
    const store = TestBed.inject(NotesStore);
    online.set(true);

    await store.sync();

    expect(store.lastError()).toBe('1 nota no se pudo subir');
    expect(reminders.rescheduleAll).toHaveBeenCalledWith([local]);
  });

  it('no deja que un error de los recordatorios rompa la sincronización', async () => {
    syncExecute.mockResolvedValue({ pushed: 0, pulled: 0 });
    reminders.rescheduleAll.mockRejectedValue(new Error('sin permiso'));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const store = TestBed.inject(NotesStore);
    online.set(true);

    await expect(store.sync()).resolves.toBeUndefined();
    expect(store.lastError()).toBeNull();
    expect(store.syncing()).toBe(false);
  });

  it('no reprograma si no hay conexión', async () => {
    const store = TestBed.inject(NotesStore);

    await store.sync();

    expect(syncExecute).not.toHaveBeenCalled();
    expect(reminders.rescheduleAll).not.toHaveBeenCalled();
  });

  it('indica si quedan notas pendientes de subir', async () => {
    const store = TestBed.inject(NotesStore);
    localNotes.next([{ ...createNote('n1'), syncStatus: 'synced' }]);
    expect(await store.hasPendingChanges()).toBe(false);

    localNotes.next([{ ...createNote('n1'), syncStatus: 'pending' }]);
    expect(await store.hasPendingChanges()).toBe(true);
  });

  it('borra los datos locales, cancela los recordatorios y reinicia el filtro', async () => {
    const store = TestBed.inject(NotesStore);
    store.updateFilter({ query: 'compras', withPhoto: true });
    store.lastError.set('error anterior');

    await store.clearLocalData();

    expect(clearExecute).toHaveBeenCalledTimes(1);
    expect(reminders.rescheduleAll).toHaveBeenCalledWith([]);
    expect(store.filter()).toEqual({ query: '' });
    expect(store.lastError()).toBeNull();
  });
});
