import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AlertController, NavController, provideIonicAngular } from '@ionic/angular';
import { createNote } from '../../../domain/models/note';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';
import { NotesStore } from '../state/notes.store';
import { NoteDetailPage } from './note-detail.page';

describe('NoteDetailPage', () => {
  const nav = { navigateBack: vi.fn() };
  const store = { findById: () => createNote('n1'), remove: vi.fn(async () => undefined) };

  /** Crea el detalle de la nota n1 con un diálogo de confirmación que responde con el rol indicado. */
  async function render(role: string): Promise<NoteDetailPage> {
    const alert = { present: async () => undefined, onDidDismiss: async () => ({ role }) };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: store },
        { provide: NavController, useValue: nav },
        { provide: AlertController, useValue: { create: async () => alert } },
        { provide: GetPhotoUrlUseCase, useValue: { execute: async () => '' } },
      ],
    });
    const fixture = TestBed.createComponent(NoteDetailPage);
    fixture.componentRef.setInput('id', 'n1');
    await fixture.whenStable();
    return fixture.componentInstance;
  }

  beforeEach(() => {
    store.remove.mockClear();
    nav.navigateBack.mockClear();
  });

  it('elimina la nota al confirmar y regresa a la lista', async () => {
    const page = await render('destructive');

    await page.remove();

    expect(store.remove).toHaveBeenCalledWith('n1');
    expect(nav.navigateBack).toHaveBeenCalledWith('/notes');
  });

  it('no elimina la nota si se cancela la confirmación', async () => {
    const page = await render('cancel');

    await page.remove();

    expect(store.remove).not.toHaveBeenCalled();
    expect(nav.navigateBack).not.toHaveBeenCalled();
  });
});
