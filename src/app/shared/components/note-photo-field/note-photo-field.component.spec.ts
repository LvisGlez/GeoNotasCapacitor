import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CameraService } from '../../../device/camera.service';
import { createNote, type Note } from '../../../domain/models/note';
import { NotePhotoFieldComponent } from './note-photo-field.component';

class FakeCameraService {
  readonly takePhoto = vi.fn<(noteId: string) => Promise<string>>();
  readonly getDisplayUrl = vi.fn<(path: string) => Promise<string>>();
}

describe('NotePhotoFieldComponent', () => {
  let camera: FakeCameraService;

  beforeEach(async () => {
    camera = new FakeCameraService();
    camera.getDisplayUrl.mockImplementation((path) =>
      Promise.resolve(`https://localhost/_capacitor_file_/${path}`),
    );

    await TestBed.configureTestingModule({
      imports: [NotePhotoFieldComponent],
      providers: [provideIonicAngular(), { provide: CameraService, useValue: camera }],
    }).compileComponents();
  });

  /** Crea el componente con la nota indicada y espera a que termine de cargar. */
  async function render(note: Note): Promise<ComponentFixture<NotePhotoFieldComponent>> {
    const fixture = TestBed.createComponent(NotePhotoFieldComponent);
    fixture.componentRef.setInput('note', note);
    await settle(fixture);
    return fixture;
  }

  /** Ejecuta la detección de cambios hasta que no queden promesas pendientes. */
  async function settle(fixture: ComponentFixture<NotePhotoFieldComponent>): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  /** Devuelve los textos de los botones visibles. */
  function buttonLabels(fixture: ComponentFixture<NotePhotoFieldComponent>): string[] {
    const element = fixture.nativeElement as HTMLElement;
    return Array.from(element.querySelectorAll('ion-button')).map(
      (b) => b.textContent?.trim() ?? '',
    );
  }

  it('muestra solo Tomar foto si la nota no tiene foto', async () => {
    const fixture = await render(createNote('n1'));

    expect(buttonLabels(fixture)).toEqual(['Tomar foto']);
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).toBeNull();
  });

  it('muestra la vista previa y los botones Cambiar y Quitar si hay foto local', async () => {
    const fixture = await render({ ...createNote('n1'), localPhotoPath: 'photos/n1.jpg' });

    const img = (fixture.nativeElement as HTMLElement).querySelector('img');
    expect(camera.getDisplayUrl).toHaveBeenCalledWith('photos/n1.jpg');
    expect(img?.getAttribute('src')).toBe('https://localhost/_capacitor_file_/photos/n1.jpg');
    expect(buttonLabels(fixture)).toEqual(['Cambiar', 'Quitar']);
  });

  it('avisa que la foto está en la nube si solo hay photoPath', async () => {
    const fixture = await render({ ...createNote('n1'), photoPath: 'user-1/n1.jpg' });

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'La foto está guardada en la nube.',
    );
    expect(camera.getDisplayUrl).not.toHaveBeenCalled();
  });

  it('emite la ruta local y limpia photoPath al tomar una foto', async () => {
    camera.takePhoto.mockResolvedValue('photos/n1.jpg');
    const fixture = await render({ ...createNote('n1'), photoPath: 'user-1/n1.jpg' });
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));

    await fixture.componentInstance.takePhoto();

    expect(camera.takePhoto).toHaveBeenCalledWith('n1');
    expect(emitted).toEqual([{ localPhotoPath: 'photos/n1.jpg', photoPath: null }]);
    expect(fixture.componentInstance.errorMessage()).toBeNull();
  });

  it('recarga la vista previa al cambiar la foto aunque la ruta sea la misma', async () => {
    camera.takePhoto.mockResolvedValue('photos/n1.jpg');
    const fixture = await render({ ...createNote('n1'), localPhotoPath: 'photos/n1.jpg' });

    await fixture.componentInstance.takePhoto();
    await settle(fixture);

    expect(camera.getDisplayUrl).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.previewUrl()).toBe(
      'https://localhost/_capacitor_file_/photos/n1.jpg?v=1',
    );
  });

  it('emite localPhotoPath y photoPath en null al quitar la foto', async () => {
    const fixture = await render({ ...createNote('n1'), localPhotoPath: 'photos/n1.jpg' });
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));

    fixture.componentInstance.removePhoto();

    expect(emitted).toEqual([{ localPhotoPath: null, photoPath: null }]);
  });

  it('muestra un mensaje y no emite nada si el usuario cancela la cámara', async () => {
    camera.takePhoto.mockRejectedValue({ code: 'OS-PLUG-CAMR-0006', message: 'cancelled' });
    const fixture = await render(createNote('n1'));
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));

    await fixture.componentInstance.takePhoto();
    await settle(fixture);

    expect(emitted).toHaveLength(0);
    expect(fixture.componentInstance.busy()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se tomó ninguna foto.',
    );
  });

  it('muestra un mensaje si se niega el permiso de la cámara', async () => {
    camera.takePhoto.mockRejectedValue({ code: 'OS-PLUG-CAMR-0003', message: 'denied' });
    const fixture = await render(createNote('n1'));

    await fixture.componentInstance.takePhoto();

    expect(fixture.componentInstance.errorMessage()).toBe(
      'Permite el acceso a la cámara en Ajustes.',
    );
  });
});
