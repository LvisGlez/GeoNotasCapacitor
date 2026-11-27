import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { createNote, type Note } from '../../domain/models/note';
import { NoteLocalDataSource } from '../local/note.local-datasource';
import { noteToDto } from '../mappers/note.mapper';
import type { NoteDto } from '../remote/note.dto';
import { NoteRemoteDataSource } from '../remote/note.remote-datasource';
import { PhotoStorageDataSource } from '../remote/photo.storage-datasource';
import { NoteRepositoryImpl, syncFailureMessage } from './note.repository.impl';

const USER_ID = 'user-1';

/** Base local en memoria con las mismas reglas que NoteLocalDataSource. */
class FakeLocalDataSource {
  readonly notes = new Map<string, Note>();
  readonly readPhoto = vi.fn((path: string) => Promise.resolve(new Blob([path])));
  readonly clear = vi.fn(() => {
    this.notes.clear();
    return Promise.resolve();
  });

  /** Devuelve las notas con cambios sin sincronizar. */
  getPending(): Promise<Note[]> {
    return Promise.resolve([...this.notes.values()].filter((n) => n.syncStatus === 'pending'));
  }

  /** Marca la nota como sincronizada si no cambió mientras se subía. */
  markSynced(note: Note, photoPath: string | null): Promise<void> {
    const current = this.notes.get(note.id);
    if (current && current.updatedAt === note.updatedAt) {
      this.notes.set(note.id, { ...current, syncStatus: 'synced', photoPath });
    }
    return Promise.resolve();
  }

  /** Aplica las notas del servidor sin pisar cambios locales pendientes o más recientes. */
  mergeRemote(remoteNotes: Note[]): Promise<void> {
    for (const remote of remoteNotes) {
      const local = this.notes.get(remote.id);
      if (local && (local.syncStatus === 'pending' || local.updatedAt >= remote.updatedAt)) {
        continue;
      }
      this.notes.set(remote.id, { ...remote, localPhotoPath: local?.localPhotoPath ?? null });
    }
    return Promise.resolve();
  }
}

/** Tabla notes del servidor en memoria. */
class FakeRemoteDataSource {
  readonly rows = new Map<string, NoteDto>();
  readonly failFor = new Set<string>();

  /** Descarga todas las filas. */
  readonly fetchAll = vi.fn(() => Promise.resolve([...this.rows.values()]));

  /** Inserta una fila nueva. */
  readonly insert = vi.fn((dto: NoteDto) => {
    this.rows.set(dto.id, dto);
    return Promise.resolve();
  });

  /** Actualiza una fila y devuelve si existía; falla para los ids de failFor. */
  readonly update = vi.fn((dto: NoteDto) => {
    if (this.failFor.has(dto.id)) return Promise.reject(new Error('Failed to fetch'));
    if (!this.rows.has(dto.id)) return Promise.resolve(false);
    this.rows.set(dto.id, dto);
    return Promise.resolve(true);
  });
}

class FakePhotoStorageDataSource {
  /** Arma la ruta como la real. */
  buildPath(userId: string, noteId: string): string {
    return `${userId}/${noteId}.jpg`;
  }

  readonly upload = vi.fn(() => Promise.resolve());
  readonly remove = vi.fn(() => Promise.resolve());
}

describe('NoteRepositoryImpl.sync', () => {
  let local: FakeLocalDataSource;
  let remote: FakeRemoteDataSource;
  let photos: FakePhotoStorageDataSource;
  let repository: NoteRepositoryImpl;

  beforeEach(() => {
    local = new FakeLocalDataSource();
    remote = new FakeRemoteDataSource();
    photos = new FakePhotoStorageDataSource();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    TestBed.configureTestingModule({
      providers: [
        NoteRepositoryImpl,
        { provide: NoteLocalDataSource, useValue: local },
        { provide: NoteRemoteDataSource, useValue: remote },
        { provide: PhotoStorageDataSource, useValue: photos },
        { provide: AuthService, useValue: { requireUserId: () => USER_ID, user: () => null } },
      ],
    });
    repository = TestBed.inject(NoteRepositoryImpl);
  });

  /** Crea una nota local con los cambios indicados. */
  function note(id: string, changes: Partial<Note> = {}): Note {
    return { ...createNote(id, 1000), userId: USER_ID, syncStatus: 'pending', ...changes };
  }

  /** Guarda notas en la base local falsa. */
  function givenLocal(...notes: Note[]): void {
    for (const n of notes) local.notes.set(n.id, n);
  }

  /** Guarda notas en el servidor falso. */
  function givenRemote(...notes: Note[]): void {
    for (const n of notes) remote.rows.set(n.id, noteToDto(n, USER_ID));
  }

  it('sube las notas pendientes y las marca como sincronizadas', async () => {
    givenLocal(note('nueva', { title: 'Nueva' }), note('lista', { syncStatus: 'synced' }));

    const result = await repository.sync();

    expect(remote.insert).toHaveBeenCalledTimes(1);
    expect(remote.rows.get('nueva')?.title).toBe('Nueva');
    expect(local.notes.get('nueva')?.syncStatus).toBe('synced');
    expect(result).toEqual({ pushed: 1, pulled: 1 });
  });

  it('actualiza en vez de insertar si la nota ya existe en el servidor', async () => {
    givenRemote(note('n1', { title: 'Vieja', syncStatus: 'synced' }));
    givenLocal(note('n1', { title: 'Editada', updatedAt: 2000 }));

    await repository.sync();

    expect(remote.update).toHaveBeenCalledTimes(1);
    expect(remote.insert).not.toHaveBeenCalled();
    expect(remote.rows.get('n1')?.title).toBe('Editada');
  });

  it('sube la foto local y guarda su ruta en Storage', async () => {
    givenLocal(note('n1', { localPhotoPath: 'photos/n1.jpg' }));

    await repository.sync();

    expect(local.readPhoto).toHaveBeenCalledWith('photos/n1.jpg');
    expect(photos.upload).toHaveBeenCalledWith('user-1/n1.jpg', expect.any(Blob));
    expect(remote.rows.get('n1')?.photo_path).toBe('user-1/n1.jpg');
    expect(local.notes.get('n1')?.photoPath).toBe('user-1/n1.jpg');
  });

  it('descarga las notas del servidor que no están en el dispositivo', async () => {
    givenRemote(note('remota', { title: 'De otro teléfono', syncStatus: 'synced' }));

    const result = await repository.sync();

    expect(local.notes.get('remota')?.title).toBe('De otro teléfono');
    expect(result.pulled).toBe(1);
  });

  it('no pisa una nota local más reciente con la versión del servidor', async () => {
    givenRemote(note('n1', { title: 'Servidor', updatedAt: 1000 }));
    givenLocal(note('n1', { title: 'Local', updatedAt: 5000, syncStatus: 'synced' }));

    await repository.sync();

    expect(local.notes.get('n1')?.title).toBe('Local');
  });

  it('no marca como sincronizada una nota que cambió mientras se subía', async () => {
    givenLocal(note('n1', { title: 'Antes', updatedAt: 1000 }));
    remote.insert.mockImplementationOnce((dto: NoteDto) => {
      remote.rows.set(dto.id, dto);
      local.notes.set('n1', note('n1', { title: 'Después', updatedAt: 2000 }));
      return Promise.resolve();
    });

    await repository.sync();

    expect(local.notes.get('n1')).toMatchObject({ title: 'Después', syncStatus: 'pending' });
  });

  it('continúa con las demás si una nota falla y al final avisa cuántas fallaron', async () => {
    givenRemote(note('mala', { syncStatus: 'synced' }));
    givenLocal(note('mala', { title: 'Falla', updatedAt: 2000 }), note('buena'));
    remote.failFor.add('mala');

    await expect(repository.sync()).rejects.toThrow(syncFailureMessage(1));

    expect(local.notes.get('buena')?.syncStatus).toBe('synced');
    expect(remote.rows.has('buena')).toBe(true);
    expect(local.notes.get('mala')).toMatchObject({ title: 'Falla', syncStatus: 'pending' });
  });

  it('descarga las notas del servidor aunque alguna falle al subir', async () => {
    givenRemote(
      note('mala', { syncStatus: 'synced' }),
      note('remota', { title: 'Nueva', syncStatus: 'synced' }),
    );
    givenLocal(note('mala', { updatedAt: 2000 }));
    remote.failFor.add('mala');

    await expect(repository.sync()).rejects.toThrow();

    expect(local.notes.get('remota')?.title).toBe('Nueva');
  });

  it('borra la foto de Storage al sincronizar una nota eliminada', async () => {
    givenRemote(note('n1', { photoPath: 'user-1/n1.jpg', syncStatus: 'synced' }));
    givenLocal(
      note('n1', { photoPath: 'user-1/n1.jpg', localPhotoPath: 'photos/n1.jpg', deleted: true }),
    );

    await repository.sync();

    expect(photos.remove).toHaveBeenCalledWith('user-1/n1.jpg');
    expect(photos.upload).not.toHaveBeenCalled();
    expect(remote.rows.get('n1')).toMatchObject({ deleted: true, photo_path: null });
  });

  it('no sube la foto de una nota eliminada que nunca se sincronizó', async () => {
    givenLocal(note('n1', { localPhotoPath: 'photos/n1.jpg', deleted: true }));

    await repository.sync();

    expect(photos.upload).not.toHaveBeenCalled();
    expect(photos.remove).not.toHaveBeenCalled();
  });

  it('deja pendiente la nota eliminada si no se pudo borrar su foto', async () => {
    photos.remove.mockRejectedValueOnce(new Error('Failed to fetch'));
    givenLocal(note('n1', { photoPath: 'user-1/n1.jpg', deleted: true }));

    await expect(repository.sync()).rejects.toThrow(syncFailureMessage(1));

    expect(local.notes.get('n1')?.syncStatus).toBe('pending');
    expect(remote.rows.has('n1')).toBe(false);
  });
});

describe('NoteRepositoryImpl.clearLocal', () => {
  it('vacía la base local', async () => {
    const local = new FakeLocalDataSource();
    local.notes.set('n1', createNote('n1'));
    TestBed.configureTestingModule({
      providers: [
        NoteRepositoryImpl,
        { provide: NoteLocalDataSource, useValue: local },
        { provide: NoteRemoteDataSource, useValue: new FakeRemoteDataSource() },
        { provide: PhotoStorageDataSource, useValue: new FakePhotoStorageDataSource() },
        { provide: AuthService, useValue: { requireUserId: () => USER_ID, user: () => null } },
      ],
    });

    await TestBed.inject(NoteRepositoryImpl).clearLocal();

    expect(local.clear).toHaveBeenCalledTimes(1);
    expect(local.notes.size).toBe(0);
  });
});

describe('syncFailureMessage', () => {
  it('usa singular y plural', () => {
    expect(syncFailureMessage(1)).toBe('1 nota no se pudo sincronizar. Se reintentará más tarde.');
    expect(syncFailureMessage(3)).toBe(
      '3 notas no se pudieron sincronizar. Se reintentará más tarde.',
    );
  });
});
