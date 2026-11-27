import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  AlertController,
  provideIonicAngular,
  type RefresherCustomEvent,
  ToastController,
} from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { createNote, type Note, type NoteFilter } from '../../../domain/models/note';
import { NotesStore } from '../state/notes.store';
import { NotesListPage } from './notes-list.page';

class FakeNotesStore {
  readonly notes = signal<Note[]>([]);
  readonly visibleNotes = signal<Note[]>([]);
  readonly filter = signal<NoteFilter>({ query: '' });
  readonly isOnline = signal(true);
  readonly syncing = signal(false);
  readonly lastError = signal<string | null>(null);
  readonly sync = vi.fn(() => Promise.resolve());
  readonly updateFilter = vi.fn((changes: Partial<NoteFilter>) =>
    this.filter.update((current) => ({ ...current, ...changes })),
  );
  readonly hasPendingChanges = vi.fn(() => Promise.resolve(false));
  readonly clearLocalData = vi.fn(() => Promise.resolve());
}

class FakeAlertController {
  role: 'cancel' | 'destructive' = 'cancel';
  readonly create = vi.fn(() =>
    Promise.resolve({
      present: () => Promise.resolve(),
      onDidDismiss: () => Promise.resolve({ role: this.role }),
    }),
  );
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
  let alerts: FakeAlertController;
  let auth: { signOut: ReturnType<typeof vi.fn<() => Promise<void>>> };

  beforeEach(async () => {
    store = new FakeNotesStore();
    toasts = new FakeToastController();
    alerts = new FakeAlertController();
    auth = { signOut: vi.fn(() => Promise.resolve()) };

    await TestBed.configureTestingModule({
      imports: [NotesListPage],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: NotesStore, useValue: store },
        { provide: ToastController, useValue: toasts },
        { provide: AlertController, useValue: alerts },
        { provide: AuthService, useValue: auth },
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

  describe('signOut', () => {
    /** Crea la página y espía la navegación. */
    async function renderWithRouter() {
      const fixture = await render();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      return { page: fixture.componentInstance, navigate };
    }

    it('sincroniza, borra los datos locales y cierra la sesión si no hay pendientes', async () => {
      const { page, navigate } = await renderWithRouter();

      await page.signOut();

      expect(store.sync).toHaveBeenCalled();
      expect(alerts.create).not.toHaveBeenCalled();
      expect(store.clearLocalData).toHaveBeenCalled();
      expect(auth.signOut).toHaveBeenCalled();
      expect(navigate).toHaveBeenCalledWith('/login', { replaceUrl: true });
      expect(store.sync.mock.invocationCallOrder[0]).toBeLessThan(
        store.clearLocalData.mock.invocationCallOrder[0],
      );
      expect(store.clearLocalData.mock.invocationCallOrder[0]).toBeLessThan(
        auth.signOut.mock.invocationCallOrder[0],
      );
    });

    it('no cierra la sesión si hay pendientes y el usuario cancela', async () => {
      store.hasPendingChanges.mockResolvedValue(true);
      alerts.role = 'cancel';
      const { page, navigate } = await renderWithRouter();

      await page.signOut();

      expect(alerts.create).toHaveBeenCalled();
      expect(store.clearLocalData).not.toHaveBeenCalled();
      expect(auth.signOut).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(page.signingOut()).toBe(false);
    });

    it('cierra la sesión si hay pendientes y el usuario confirma', async () => {
      store.hasPendingChanges.mockResolvedValue(true);
      alerts.role = 'destructive';
      const { page } = await renderWithRouter();

      await page.signOut();

      expect(store.clearLocalData).toHaveBeenCalled();
      expect(auth.signOut).toHaveBeenCalled();
    });

    it('avisa si no se pudo cerrar la sesión', async () => {
      auth.signOut.mockRejectedValue(new Error('Failed to fetch'));
      const { page, navigate } = await renderWithRouter();

      await page.signOut();

      expect(navigate).not.toHaveBeenCalled();
      expect(toasts.create).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'No se pudo cerrar la sesión. Intenta de nuevo.' }),
      );
    });
  });

  describe('filtros', () => {
    /** Devuelve el texto visible de la página. */
    function text(fixture: ComponentFixture<NotesListPage>): string {
      return (fixture.nativeElement as HTMLElement).textContent ?? '';
    }

    /** Vuelve a renderizar después de cambiar el estado. */
    async function update(fixture: ComponentFixture<NotesListPage>): Promise<void> {
      fixture.detectChanges();
      await fixture.whenStable();
    }

    it('muestra los chips Con foto, Con ubicación y Con recordatorio', async () => {
      const fixture = await render();
      const labels = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll('ion-chip'),
      ).map((chip) => chip.textContent?.trim());

      expect(labels).toEqual(['Con foto', 'Con ubicación', 'Con recordatorio']);
    });

    it('activa y desactiva un filtro con toggleFilter', async () => {
      const fixture = await render();
      const page = fixture.componentInstance;

      page.toggleFilter('withPhoto');
      expect(store.updateFilter).toHaveBeenLastCalledWith({ withPhoto: true });
      expect(store.filter().withPhoto).toBe(true);

      page.toggleFilter('withPhoto');
      expect(store.updateFilter).toHaveBeenLastCalledWith({ withPhoto: false });
    });

    it('activa el filtro al tocar su chip', async () => {
      const fixture = await render();
      const chips = (fixture.nativeElement as HTMLElement).querySelectorAll('ion-chip');

      (chips[1] as HTMLElement).click();

      expect(store.updateFilter).toHaveBeenCalledWith({ withLocation: true });
    });

    it('muestra el mensaje de lista vacía si no hay notas', async () => {
      const fixture = await render();

      expect(text(fixture)).toContain('Aún no tienes notas.');
      expect(text(fixture)).not.toContain('Sin resultados');
    });

    it('muestra Sin resultados si hay notas pero ninguna cumple el filtro', async () => {
      const fixture = await render();
      store.notes.set([createNote('n1')]);
      store.visibleNotes.set([]);
      await update(fixture);

      expect(text(fixture)).toContain('Sin resultados');
      expect(text(fixture)).not.toContain('Aún no tienes notas.');
    });

    it('no muestra ningún mensaje si hay notas visibles', async () => {
      const fixture = await render();
      store.notes.set([createNote('n1')]);
      store.visibleNotes.set([createNote('n1')]);
      await update(fixture);

      expect(text(fixture)).not.toContain('Sin resultados');
      expect(text(fixture)).not.toContain('Aún no tienes notas.');
    });

    it('quita la búsqueda y todos los filtros', async () => {
      const fixture = await render();
      store.filter.set({ query: 'casa', withPhoto: true, withReminder: true });

      fixture.componentInstance.clearFilters();

      expect(store.filter()).toEqual({
        query: '',
        withPhoto: false,
        withLocation: false,
        withReminder: false,
      });
    });
  });
});
