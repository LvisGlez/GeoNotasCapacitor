import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { NetworkService } from '../../../core/network/network.service';
import { ReminderService } from '../../../device/reminder.service';
import { createNote, type Note } from '../../../domain/models/note';
import { ClassifyRemindersUseCase } from '../../../domain/use-cases/classify-reminders.use-case';
import { DeleteNoteUseCase } from '../../../domain/use-cases/delete-note.use-case';
import { ObserveNotesUseCase } from '../../../domain/use-cases/observe-notes.use-case';
import { SaveNoteUseCase } from '../../../domain/use-cases/save-note.use-case';
import { SearchNotesUseCase } from '../../../domain/use-cases/search-notes.use-case';
import { SyncNotesUseCase } from '../../../domain/use-cases/sync-notes.use-case';
import { NotesStore } from './notes.store';

describe('NotesStore', () => {
  const online = signal(true);
  const syncNotes = { execute: vi.fn(async () => ({ pushed: 0, pulled: 0 })) };
  const saveNote = { execute: vi.fn(async (note: Note) => note) };
  let notes: Note[] = [];

  /** Crea el store con casos de uso falsos y sin sesión, para que no sincronice al iniciar. */
  function create(): NotesStore {
    TestBed.configureTestingModule({
      providers: [
        NotesStore,
        { provide: SaveNoteUseCase, useValue: saveNote },
        { provide: DeleteNoteUseCase, useValue: { execute: async () => undefined } },
        { provide: SyncNotesUseCase, useValue: syncNotes },
        { provide: ObserveNotesUseCase, useValue: { execute: () => of(notes) } },
        { provide: SearchNotesUseCase, useValue: new SearchNotesUseCase() },
        { provide: ClassifyRemindersUseCase, useValue: new ClassifyRemindersUseCase() },
        { provide: ReminderService, useValue: { schedule: vi.fn(), cancel: vi.fn() } },
        { provide: NetworkService, useValue: { isOnline: online } },
        { provide: AuthService, useValue: { isAuthenticated: signal(false) } },
      ],
    });
    return TestBed.inject(NotesStore);
  }

  beforeEach(() => {
    notes = [];
    saveNote.execute.mockClear();
    online.set(true);
    syncNotes.execute.mockReset();
    syncNotes.execute.mockResolvedValue({ pushed: 0, pulled: 0 });
  });

  it('sube la nota en cuanto se guarda si hay conexión', async () => {
    const store = create();

    await store.save({ ...createNote('n1'), title: 'Nota' });
    await vi.waitFor(() => expect(syncNotes.execute).toHaveBeenCalledTimes(1));
  });

  it('no intenta subirla sin conexión', async () => {
    online.set(false);
    const store = create();

    await store.save({ ...createNote('n1'), title: 'Nota' });

    expect(syncNotes.execute).not.toHaveBeenCalled();
  });

  it('repite la sincronización si llegó un cambio mientras otra estaba en curso', async () => {
    let finishFirst!: () => void;
    syncNotes.execute.mockImplementationOnce(
      () => new Promise((resolve) => (finishFirst = () => resolve({ pushed: 0, pulled: 0 }))),
    );
    const store = create();

    const first = store.sync();
    await store.sync();
    finishFirst();
    await first;

    expect(syncNotes.execute).toHaveBeenCalledTimes(2);
  });

  it('guarda el mensaje del error de Supabase', async () => {
    syncNotes.execute.mockRejectedValueOnce({ message: 'Bucket not found' });
    const store = create();

    await store.sync();

    expect(store.lastError()).toBe('Bucket not found');
  });

  it('filtra solo las notas con el recordatorio vencido', () => {
    const now = Date.now();
    notes = [
      { ...createNote('vencida'), title: 'Vencida', reminderAt: now - 60_000 },
      { ...createNote('proxima'), title: 'Próxima', reminderAt: now + 3_600_000 },
      { ...createNote('sin'), title: 'Sin recordatorio' },
    ];
    const store = create();

    store.onlyOverdue.set(true);

    expect(store.visibleNotes().map((note) => note.id)).toEqual(['vencida']);
    expect(store.reminderGroups().upcoming.map((note) => note.id)).toEqual(['proxima']);
    store.clearFilters();
    expect(store.visibleNotes()).toHaveLength(3);
  });

  it('marca el recordatorio como hecho quitándolo de la nota', async () => {
    const store = create();

    await store.completeReminder({ ...createNote('n1'), title: 'Nota', reminderAt: 1 });

    expect(saveNote.execute).toHaveBeenCalledWith(expect.objectContaining({ reminderAt: null }));
  });
});
