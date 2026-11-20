import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNote, type Note } from '../../../domain/models/note';
import { NotesStore } from '../state/notes.store';
import { NoteEditorPage } from './note-editor.page';

class FakeNotesStore {
  readonly savedNotes: Note[] = [];
  readonly notesList: Note[] = [];

  /** Busca una nota por id dentro de la lista de prueba. */
  findById(id: string): Note | undefined {
    return this.notesList.find((n) => n.id === id);
  }

  /** Guarda la nota en la lista de guardadas y la retorna. */
  save(note: Note): Promise<Note> {
    this.savedNotes.push(note);
    return Promise.resolve(note);
  }

  /** Simula la eliminación de una nota. */
  remove(): Promise<void> {
    return Promise.resolve();
  }
}

describe('NoteEditorPage', () => {
  let fakeStore: FakeNotesStore;
  let router: Router;

  beforeEach(async () => {
    fakeStore = new FakeNotesStore();

    await TestBed.configureTestingModule({
      imports: [NoteEditorPage],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: fakeStore },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  it('inicializa un borrador nuevo con id cuando no se pasa id', async () => {
    const fixture = TestBed.createComponent(NoteEditorPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.draft().id).toBeTruthy();
    expect(component.draft().title).toBe('');
    expect(component.draft().content).toBe('');
  });

  it('carga la nota existente en draft cuando se proporciona id', async () => {
    const existingNote = {
      ...createNote('nota-123'),
      title: 'Nota existente',
      content: 'Contenido original',
    };
    fakeStore.notesList.push(existingNote);

    const fixture = TestBed.createComponent(NoteEditorPage);
    fixture.componentRef.setInput('id', 'nota-123');
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(component.draft().id).toBe('nota-123');
    expect(component.draft().title).toBe('Nota existente');
    expect(component.draft().content).toBe('Contenido original');
  });

  it('actualiza campos del borrador con patch()', async () => {
    const fixture = TestBed.createComponent(NoteEditorPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.patch({ title: 'Nuevo título', latitude: 19.43, longitude: -99.13 });

    expect(component.draft().title).toBe('Nuevo título');
    expect(component.draft().latitude).toBe(19.43);
    expect(component.draft().longitude).toBe(-99.13);
  });

  it('muestra error y no guarda si el título está vacío', async () => {
    const fixture = TestBed.createComponent(NoteEditorPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.patch({ title: '   ', content: 'Contenido sin título' });
    await component.save();

    expect(component.errorMessage()).toBe('La nota necesita un título.');
    expect(fakeStore.savedNotes).toHaveLength(0);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('guarda la nota y navega a /notes cuando el título es válido', async () => {
    const fixture = TestBed.createComponent(NoteEditorPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.patch({ title: 'Reunión de campo', content: 'Detalles' });
    await component.save();

    expect(component.errorMessage()).toBeNull();
    expect(fakeStore.savedNotes).toHaveLength(1);
    expect(fakeStore.savedNotes[0].title).toBe('Reunión de campo');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/notes');
  });

  it('muestra el error si la llamada a store.save falla', async () => {
    vi.spyOn(fakeStore, 'save').mockRejectedValueOnce(new Error('Fallo de almacenamiento'));

    const fixture = TestBed.createComponent(NoteEditorPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.patch({ title: 'Nota válida' });
    await component.save();

    expect(component.errorMessage()).toBe('Fallo de almacenamiento');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
