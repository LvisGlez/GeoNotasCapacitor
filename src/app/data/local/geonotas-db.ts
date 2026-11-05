import { Injectable } from '@angular/core';
import Dexie, { type EntityTable } from 'dexie';
import type { Note } from '../../domain/models/note';

/** Singleton: una sola base IndexedDB (Dexie) para toda la app. */
@Injectable({ providedIn: 'root' })
export class GeoNotasDb extends Dexie {
  declare readonly notes: EntityTable<Note, 'id'>;

  /** Define el nombre y el esquema de la base local. */
  constructor() {
    super('geonotas');
    this.version(1).stores({ notes: 'id, updatedAt, syncStatus' });
  }
}
