import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular, type RefresherCustomEvent, ToastController } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import type { Note, NoteFilter } from '../../../domain/models/note';
import { NotesStore } from '../state/notes.store';
import { NotesListPage } from './notes-list.page';

class FakeNotesStore {
  readonly visibleNotes = signal<Note[]>([]);
  readonly filter = signal<NoteFilter>({ query: '' });
  readonly isOnline = signal(true);
  readonly syncing = signal(false);
  readonly lastError = signal<string | null>(null);
  readonly sync = vi.fn(() => Promise.resolve());
  readonly updateFilter = vi.fn();
}

class FakeToastController {
  readonly present = vi.fn(() => Promise.resolve());
  readonly create = vi.fn((options: { buttons: { handler: () => void }[] }) => {
    this.lastOptions = options;
    return Promise.resolve({ present: this.present });
  });
  lastOptions: { buttons: { handler: () => void }[] } | null = null;
}

describe('NotesListPage', () => {
  let store: FakeNotesStore;
  let toasts: FakeToastController;

  beforeEach(async () => {
    store = new FakeNotesStore();
    toasts = new FakeToastController();

    await TestBed.configureTestingModule({
      imports: [NotesListPage],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: store },
        { provide: ToastController, useValue: toasts },
        { provide: AuthService, useValue: { signOut: vi.fn() } },
      ],
    }).compileComponents();
  });

  /** Crea la página y espera el primer render. */
  async function render(): Promise<ComponentFixture<NotesListPage>> {
    const fixture = TestBed.createComponent(NotesListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  /** Busca un elemento dentro de la página. */
  function query(fixture: ComponentFixture<NotesListPage>, selector: string): Element | null {
    return (fixture.nativeElement as HTMLElement).querySelector(selector);
  }

  it('muestra la barra de progreso solo mientras sincroniza', async () => {
    const fixture = await render();
    expect(query(fixture, 'ion-progress-bar')).toBeNull();

    store.syncing.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(query(fixture, 'ion-progress-bar')).not.toBeNull();
  });

  it('incluye el refresher para deslizar y sincronizar', async () => {
    const fixture = await render();

    expect(query(fixture, 'ion-refresher')).not.toBeNull();
  });

  it('sincroniza al deslizar y completa el refresher', async () => {
    const fixture = await render();
    const complete = vi.fn(() => Promise.resolve());
    const event = { target: { complete } } as unknown as RefresherCustomEvent;

    await fixture.componentInstance.refresh(event);

    expect(store.sync).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('completa el refresher aunque la sincronización lance un error', async () => {
    store.sync.mockRejectedValueOnce(new Error('falló'));
    const fixture = await render();
    const complete = vi.fn(() => Promise.resolve());
    const event = { target: { complete } } as unknown as RefresherCustomEvent;

    await expect(fixture.componentInstance.refresh(event)).rejects.toThrow('falló');

    expect(complete).toHaveBeenCalledTimes(1);
  });

  it('muestra un toast con el error y permite reintentar', async () => {
    const fixture = await render();
    expect(toasts.create).not.toHaveBeenCalled();

    store.lastError.set('1 nota no se pudo subir');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(toasts.create).toHaveBeenCalledWith(
      expect.objectContaining({
        header: 'No se pudo sincronizar',
        message: '1 nota no se pudo subir',
      }),
    );
    expect(toasts.present).toHaveBeenCalled();

    toasts.lastOptions?.buttons[0].handler();
    expect(store.sync).toHaveBeenCalled();
  });
});
