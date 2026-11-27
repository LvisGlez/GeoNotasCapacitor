import { beforeEach, describe, expect, it } from 'vitest';
import { createNote, type Note, type NoteFilter } from '../models/note';
import { SearchNotesUseCase } from './search-notes.use-case';

/** Crea una nota con los cambios indicados. */
function note(id: string, changes: Partial<Note> = {}): Note {
  return { ...createNote(id), ...changes };
}

/** Devuelve los ids de las notas, para comparar resultados. */
function ids(notes: Note[]): string[] {
  return notes.map((n) => n.id);
}

describe('SearchNotesUseCase', () => {
  let useCase: SearchNotesUseCase;

  beforeEach(() => {
    useCase = new SearchNotesUseCase();
  });

  /** Ejecuta la búsqueda con un filtro que por defecto no tiene texto. */
  function search(notes: Note[], filter: Partial<NoteFilter>): string[] {
    return ids(useCase.execute(notes, { query: '', ...filter }));
  }

  describe('texto', () => {
    const notes = [
      note('compras', { title: 'Lista de compras', content: 'Leche y pan' }),
      note('trabajo', { title: 'Reunión', content: 'Revisar el informe' }),
    ];

    it('devuelve todas las notas si no hay texto', () => {
      expect(search(notes, {})).toEqual(['compras', 'trabajo']);
      expect(search(notes, { query: '   ' })).toEqual(['compras', 'trabajo']);
    });

    it('busca en el título y en el contenido', () => {
      expect(search(notes, { query: 'compras' })).toEqual(['compras']);
      expect(search(notes, { query: 'informe' })).toEqual(['trabajo']);
    });

    it('no distingue mayúsculas', () => {
      expect(search(notes, { query: 'LECHE' })).toEqual(['compras']);
    });

    it('ignora los espacios al inicio y al final', () => {
      expect(search(notes, { query: '  pan  ' })).toEqual(['compras']);
    });

    it('no devuelve nada si ninguna nota coincide', () => {
      expect(search(notes, { query: 'vacaciones' })).toEqual([]);
    });
  });

  describe('acentos', () => {
    const notes = [
      note('camion', { title: 'Camión de mudanza' }),
      note('pinguino', { content: 'Foto del pingüino' }),
      note('nino', { title: 'Cumpleaños del niño' }),
    ];

    it('"camion" encuentra "Camión"', () => {
      expect(search(notes, { query: 'camion' })).toEqual(['camion']);
    });

    it('un texto con acento encuentra uno sin acento y viceversa', () => {
      const plain = [note('sin', { title: 'Reunion' })];
      expect(search(plain, { query: 'reunión' })).toEqual(['sin']);
      expect(search(notes, { query: 'CAMIÓN' })).toEqual(['camion']);
    });

    it('ignora la diéresis', () => {
      expect(search(notes, { query: 'pinguino' })).toEqual(['pinguino']);
    });

    it('trata la ñ como n', () => {
      expect(search(notes, { query: 'nino' })).toEqual(['nino']);
      expect(search(notes, { query: 'cumpleanos' })).toEqual(['nino']);
    });
  });

  describe('filtros', () => {
    const notes = [
      note('local', { localPhotoPath: 'photos/local.jpg' }),
      note('remota', { photoPath: 'user-1/remota.jpg' }),
      note('ubicacion', { latitude: 19.4, longitude: -99.1 }),
      note('recordatorio', { reminderAt: 1_700_000_000_000 }),
      note('vacia'),
    ];

    it('con foto incluye las fotos locales y las del servidor', () => {
      expect(search(notes, { withPhoto: true })).toEqual(['local', 'remota']);
    });

    it('con ubicación', () => {
      expect(search(notes, { withLocation: true })).toEqual(['ubicacion']);
    });

    it('con recordatorio', () => {
      expect(search(notes, { withReminder: true })).toEqual(['recordatorio']);
    });

    it('combina varios filtros y el texto', () => {
      const mixed = [
        note('todo', { title: 'Paseo', localPhotoPath: 'p.jpg', latitude: 1, longitude: 2 }),
        note('solo-foto', { title: 'Paseo', localPhotoPath: 'p.jpg' }),
        note('otro-texto', { title: 'Otro', localPhotoPath: 'p.jpg', latitude: 1, longitude: 2 }),
      ];

      expect(search(mixed, { query: 'paseo', withPhoto: true, withLocation: true })).toEqual([
        'todo',
      ]);
    });

    it('un filtro en false no excluye nada', () => {
      expect(search(notes, { withPhoto: false, withReminder: false })).toHaveLength(5);
    });
  });
});
