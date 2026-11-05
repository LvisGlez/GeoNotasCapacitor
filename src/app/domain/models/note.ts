export type SyncStatus = 'pending' | 'synced';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface Note {
  id: string;
  userId: string | null;
  title: string;
  content: string;
  photoPath: string | null;
  localPhotoPath: string | null;
  latitude: number | null;
  longitude: number | null;
  reminderAt: number | null;
  updatedAt: number;
  deleted: boolean;
  syncStatus: SyncStatus;
}

export interface NoteFilter {
  query: string;
  withPhoto?: boolean;
  withLocation?: boolean;
  withReminder?: boolean;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
}

/** Crea una nota vacía con el id indicado, lista para editarse. */
export function createNote(id: string, now: number = Date.now()): Note {
  return {
    id,
    userId: null,
    title: '',
    content: '',
    photoPath: null,
    localPhotoPath: null,
    latitude: null,
    longitude: null,
    reminderAt: null,
    updatedAt: now,
    deleted: false,
    syncStatus: 'pending',
  };
}
