import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  type AlertButton,
  type AlertOptions,
  AlertController,
  provideIonicAngular,
} from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNote, type Note } from '../../../domain/models/note';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';
import { NotesStore } from '../state/notes.store';
import { NoteDetailPage } from './note-detail.page';

class FakeNotesStore {
  readonly notesList: Note[] = [];
  readonly removedIds: string[] = [];

  /** Busca una nota por id dentro de la lista de prueba. */
  findById(id: string): Note | undefined {
    return this.notesList.find((n) => n.id === id);
  }

  /** Simula el guardado de una nota. */
  save(note: Note): Promise<Note> {
    return Promise.resolve(note);
  }

  /** Registra el id de la nota eliminada. */
  remove(id: string): Promise<void> {
    this.removedIds.push(id);
    return Promise.resolve();
  }
}

describe('NoteDetailPage', () => {
  let fakeStore: FakeNotesStore;
  let router: Router;
  let alertControllerMock: { create: ReturnType<typeof vi.fn> };
  let createdAlertOptions: AlertOptions | null;

  beforeEach(async () => {
    fakeStore = new FakeNotesStore();
    createdAlertOptions = null;
    alertControllerMock = {
      create: vi.fn().mockImplementation((options: AlertOptions) => {
        createdAlertOptions = options;
        return Promise.resolve({
          present: vi.fn().mockResolvedValue(undefined),
        });
      }),
    };

    await TestBed.configureTestingModule({
      imports: [NoteDetailPage],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: fakeStore },
        { provide: AlertController, useValue: alertControllerMock },
        { provide: GetPhotoUrlUseCase, useValue: { execute: vi.fn() } },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  it('muestra "Nota no encontrada." si la nota no existe en el store', async () => {
    const fixture = TestBed.createComponent(NoteDetailPage);
    fixture.componentRef.setInput('id', 'inexistente');
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Nota no encontrada.');
  });

  it('muestra título, contenido y fecha de última modificación si la nota existe', async () => {
    const note = {
      ...createNote('n1', 1_700_000_000_000),
      title: 'Nota de inspección',
      content: 'Revisión en el sector 3',
    };
    fakeStore.notesList.push(note);

    const fixture = TestBed.createComponent(NoteDetailPage);
    fixture.componentRef.setInput('id', 'n1');
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Nota de inspección');
    expect(element.querySelector('.content')?.textContent).toContain('Revisión en el sector 3');
    expect(element.querySelector('.updated-at')?.textContent).toContain('Última modificación:');
  });

  it('presenta alerta de confirmación al llamar a remove() y no elimina si se cancela', async () => {
    const note = createNote('n2');
    fakeStore.notesList.push(note);

    const fixture = TestBed.createComponent(NoteDetailPage);
    fixture.componentRef.setInput('id', 'n2');
    fixture.detectChanges();
    await fixture.whenStable();

    await fixture.componentInstance.remove();

    expect(alertControllerMock.create).toHaveBeenCalled();
    expect(createdAlertOptions?.header).toBe('Eliminar nota');
    expect(fakeStore.removedIds).toHaveLength(0);
  });

  it('elimina la nota y navega a /notes al confirmar en la alerta', async () => {
    const note = createNote('n3');
    fakeStore.notesList.push(note);

    const fixture = TestBed.createComponent(NoteDetailPage);
    fixture.componentRef.setInput('id', 'n3');
    fixture.detectChanges();
    await fixture.whenStable();

    await fixture.componentInstance.remove();

    const buttons = createdAlertOptions?.buttons as AlertButton[] | undefined;
    const deleteButton = buttons?.find((b) => b.role === 'destructive');
    expect(deleteButton).toBeDefined();

    if (typeof deleteButton?.handler === 'function') {
      await deleteButton.handler(undefined);
    }

    expect(fakeStore.removedIds).toEqual(['n3']);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/notes');
  });
});
