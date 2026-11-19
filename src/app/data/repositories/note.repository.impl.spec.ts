import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../core/auth/auth.service';
import { createNote, type Note } from '../../domain/models/note';
import { NoteLocalDataSource } from '../local/note.local-datasource';
import type { NoteDto } from '../remote/note.dto';
import { NoteRemoteDataSource } from '../remote/note.remote-datasource';
import { PhotoStorageDataSource } from '../remote/photo.storage-datasource';
import { NoteRepositoryImpl } from './note.repository.impl';

const DUPLICATE_KEY = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "notes_pkey"',
};

describe('NoteRepositoryImpl.sync', () => {
  let pending: Note[];
  let local: {
    getPending: () => Promise<Note[]>;
    markSynced: ReturnType<typeof vi.fn>;
    replace: ReturnType<typeof vi.fn>;
    mergeRemote: ReturnType<typeof vi.fn>;
  };
  let remote: {
    update: ReturnType<typeof vi.fn>;
    insert: ReturnType<typeof vi.fn>;
    exists: ReturnType<typeof vi.fn>;
    fetchAll: ReturnType<typeof vi.fn>;
  };

  /** Crea el repositorio con datasources falsos y la sesión del usuario u1. */
  function create(): NoteRepositoryImpl {
    TestBed.configureTestingModule({
      providers: [
        NoteRepositoryImpl,
        { provide: NoteLocalDataSource, useValue: local },
        { provide: NoteRemoteDataSource, useValue: remote },
        { provide: PhotoStorageDataSource, useValue: {} },
        { provide: AuthService, useValue: { requireUserId: () => 'u1' } },
      ],
    });
    return TestBed.inject(NoteRepositoryImpl);
  }

  /** Crea una nota pendiente con título. */
  function pendingNote(id: string, title = `Nota ${id}`): Note {
    return { ...createNote(id, 1000), title, userId: 'u0' };
  }

  beforeEach(() => {
    pending = [pendingNote('n1')];
    local = {
      getPending: async () => pending,
      markSynced: vi.fn(async () => undefined),
      replace: vi.fn(async () => undefined),
      mergeRemote: vi.fn(async () => undefined),
    };
    remote = {
      update: vi.fn(async () => false),
      insert: vi.fn(async () => undefined),
      exists: vi.fn(async () => false),
      fetchAll: vi.fn(async () => []),
    };
  });

  it('inserta la nota nueva y la marca como sincronizada', async () => {
    await create().sync();

    expect(remote.insert).toHaveBeenCalledTimes(1);
    expect(local.markSynced).toHaveBeenCalledWith(pending[0], null);
  });

  it('si otra pestaña la subió al mismo tiempo, la actualiza en lugar de fallar', async () => {
    remote.insert.mockRejectedValueOnce(DUPLICATE_KEY);
    remote.update.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await create().sync();

    expect(local.markSynced).toHaveBeenCalledTimes(1);
    expect(local.replace).not.toHaveBeenCalled();
  });

  it('si el id es de otra cuenta, la sube como copia con id nuevo', async () => {
    remote.insert.mockRejectedValueOnce(DUPLICATE_KEY);

    await create().sync();

    const copy = local.replace.mock.calls[0][1] as Note;
    expect(local.replace).toHaveBeenCalledWith('n1', expect.objectContaining({ userId: 'u1' }));
    expect(copy.id).not.toBe('n1');
    expect((remote.insert.mock.calls[1][0] as NoteDto).id).toBe(copy.id);
    expect(local.markSynced).toHaveBeenCalledWith(copy, null);
  });

  it('avisa si falta la política de UPDATE y sigue con las demás notas', async () => {
    pending = [pendingNote('n1', 'Primera'), pendingNote('n2', 'Segunda')];
    remote.insert.mockRejectedValueOnce(DUPLICATE_KEY);
    remote.exists.mockResolvedValueOnce(true);

    await expect(create().sync()).rejects.toThrow(
      'No se pudo subir "Primera": Supabase no deja actualizar la nota',
    );
    expect(local.markSynced).toHaveBeenCalledWith(pending[1], null);
    expect(local.mergeRemote).toHaveBeenCalled();
  });
});
