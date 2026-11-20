import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CameraService } from '../../../device/camera.service';
import { createNote, type Note } from '../../../domain/models/note';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';
import { NotePhotoComponent } from './note-photo.component';

class FakeCameraService {
  readonly getDisplayUrl = vi.fn<(path: string) => Promise<string>>();
}

class FakeGetPhotoUrlUseCase {
  readonly execute = vi.fn<(path: string) => Promise<string>>();
}

describe('NotePhotoComponent', () => {
  let camera: FakeCameraService;
  let getPhotoUrl: FakeGetPhotoUrlUseCase;

  beforeEach(async () => {
    camera = new FakeCameraService();
    getPhotoUrl = new FakeGetPhotoUrlUseCase();
    camera.getDisplayUrl.mockImplementation((path) =>
      Promise.resolve(`https://localhost/_capacitor_file_/${path}`),
    );
    getPhotoUrl.execute.mockImplementation((path) =>
      Promise.resolve(`https://storage.test/${path}?token=abc`),
    );

    await TestBed.configureTestingModule({
      imports: [NotePhotoComponent],
      providers: [
        provideIonicAngular(),
        { provide: CameraService, useValue: camera },
        { provide: GetPhotoUrlUseCase, useValue: getPhotoUrl },
      ],
    }).compileComponents();
  });

  /** Crea el componente con la nota indicada y espera a que cargue la foto. */
  async function render(note: Note): Promise<ComponentFixture<NotePhotoComponent>> {
    const fixture = TestBed.createComponent(NotePhotoComponent);
    fixture.componentRef.setInput('note', note);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    return fixture;
  }

  /** Devuelve el src de la imagen mostrada, o null si no hay imagen. */
  function imageSrc(fixture: ComponentFixture<NotePhotoComponent>): string | null {
    return (fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src') ?? null;
  }

  it('no muestra nada si la nota no tiene foto', async () => {
    const fixture = await render(createNote('n1'));

    expect(imageSrc(fixture)).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('');
    expect(camera.getDisplayUrl).not.toHaveBeenCalled();
    expect(getPhotoUrl.execute).not.toHaveBeenCalled();
  });

  it('muestra la foto local con CameraService.getDisplayUrl', async () => {
    const note = { ...createNote('n1', 1000), localPhotoPath: 'photos/n1.jpg' };
    const fixture = await render(note);

    expect(camera.getDisplayUrl).toHaveBeenCalledWith('photos/n1.jpg');
    expect(imageSrc(fixture)).toBe('https://localhost/_capacitor_file_/photos/n1.jpg?v=1000');
    expect(getPhotoUrl.execute).not.toHaveBeenCalled();
  });

  it('pide una URL firmada si la nota solo tiene la foto en el servidor', async () => {
    const note = { ...createNote('n1'), photoPath: 'user-1/n1.jpg' };
    const fixture = await render(note);

    expect(getPhotoUrl.execute).toHaveBeenCalledWith('user-1/n1.jpg');
    expect(imageSrc(fixture)).toBe('https://storage.test/user-1/n1.jpg?token=abc');
    expect(camera.getDisplayUrl).not.toHaveBeenCalled();
  });

  it('usa la foto del servidor si la foto local ya no existe', async () => {
    camera.getDisplayUrl.mockRejectedValue(new Error('File does not exist'));
    const note = {
      ...createNote('n1'),
      localPhotoPath: 'photos/n1.jpg',
      photoPath: 'user-1/n1.jpg',
    };
    const fixture = await render(note);

    expect(imageSrc(fixture)).toBe('https://storage.test/user-1/n1.jpg?token=abc');
  });

  it('muestra un mensaje si no se puede obtener la URL firmada', async () => {
    getPhotoUrl.execute.mockRejectedValue(new Error('Failed to fetch'));
    const fixture = await render({ ...createNote('n1'), photoPath: 'user-1/n1.jpg' });

    expect(imageSrc(fixture)).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se pudo cargar la foto. Revisa tu conexión.',
    );
  });

  it('deja de mostrar la foto cuando la nota ya no tiene foto', async () => {
    const fixture = await render({ ...createNote('n1'), localPhotoPath: 'photos/n1.jpg' });
    expect(imageSrc(fixture)).not.toBeNull();

    fixture.componentRef.setInput('note', createNote('n1'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(imageSrc(fixture)).toBeNull();
  });
});
