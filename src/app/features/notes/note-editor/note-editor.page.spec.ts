import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { createNote, type Note } from '../../../domain/models/note';
import { NotesStore } from '../state/notes.store';
import { NoteEditorPage } from './note-editor.page';

describe('NoteEditorPage', () => {
  const nav = { navigateBack: vi.fn() };
  const store = {
    notes: [] as Note[],
    findById(id: string) {
      return this.notes.find((note) => note.id === id);
    },
    save: vi.fn(async (note: Note) => note),
  };

  /** Crea el editor, para una nota nueva o para la nota con el id indicado. */
  async function render(id?: string): Promise<ComponentFixture<NoteEditorPage>> {
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: store },
        { provide: NavController, useValue: nav },
      ],
    });
    const fixture = TestBed.createComponent(NoteEditorPage);
    if (id) fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    return fixture;
  }

  beforeEach(() => {
    store.notes = [];
    store.save.mockClear();
    nav.navigateBack.mockClear();
  });

  it('guarda una nota nueva con los cambios hechos con patch y regresa a la lista', async () => {
    const page = (await render()).componentInstance;

    page.patch({ title: 'Visita a campo' });
    page.patch({ latitude: 19.4, longitude: -99.1 });
    await page.save();

    expect(store.save).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Visita a campo', latitude: 19.4, longitude: -99.1 }),
    );
    expect(nav.navigateBack).toHaveBeenCalledWith('/notes');
  });

  it('carga la nota existente para editarla', async () => {
    const note = { ...createNote('n1'), title: 'Original', content: 'Texto' };
    store.notes = [note];

    const page = (await render('n1')).componentInstance;

    expect(page.draft()).toEqual(note);
  });

  it('muestra el error y se queda en el editor si la nota no se puede guardar', async () => {
    const fixture = await render();
    store.save.mockRejectedValueOnce(new Error('No se pudo guardar la nota.'));

    fixture.componentInstance.patch({ title: 'Visita a campo' });
    await fixture.componentInstance.save();
    await fixture.whenStable();

    const error = (fixture.nativeElement as HTMLElement).querySelector('.form-error');
    expect(error?.textContent).toContain('No se pudo guardar la nota.');
    expect(nav.navigateBack).not.toHaveBeenCalled();
  });

  it('no guarda un título o contenido con signos como ">>>" y marca los campos con su error', async () => {
    const fixture = await render();

    fixture.componentInstance.patch({ title: ' >>>', content: '!!!' });
    await fixture.componentInstance.save();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const errors = [...element.querySelectorAll('.field-error')].map((p) => p.textContent?.trim());
    expect(store.save).not.toHaveBeenCalled();
    expect(errors).toEqual([
      'El título no puede llevar los signos < ni >.',
      'El contenido necesita letras o números, no solo signos.',
    ]);
    expect(element.querySelectorAll('.field.invalid')).toHaveLength(2);
  });

  it('no muestra errores antes de que se toquen los campos', async () => {
    const element = (await render()).nativeElement as HTMLElement;

    expect(element.querySelector('.field.invalid')).toBeNull();
    expect(element.querySelector('.field-error')).toBeNull();
  });
});
