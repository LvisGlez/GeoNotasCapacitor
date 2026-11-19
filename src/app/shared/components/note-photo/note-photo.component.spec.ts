import { TestBed } from '@angular/core/testing';
import { CameraService } from '../../../device/camera.service';
import { createNote, type Note } from '../../../domain/models/note';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';
import { NotePhotoComponent } from './note-photo.component';

describe('NotePhotoComponent', () => {
  /** Muestra la foto de la nota con una cámara y un caso de uso falsos, y devuelve el src de la imagen. */
  async function render(note: Note): Promise<string | null> {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CameraService,
          useValue: { getDisplayUrl: async (path: string) => `local:${path}` },
        },
        {
          provide: GetPhotoUrlUseCase,
          useValue: { execute: async (path: string) => `firmada:${path}` },
        },
      ],
    });
    const fixture = TestBed.createComponent(NotePhotoComponent);
    fixture.componentRef.setInput('note', note);
    await fixture.whenStable();
    // La URL llega en una promesa aparte; se espera una vuelta del event loop antes de leerla.
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src') ?? null;
  }

  it('muestra la foto guardada en el dispositivo', async () => {
    expect(await render({ ...createNote('n1'), localPhotoPath: 'photos/n1.jpg' })).toBe(
      'local:photos/n1.jpg',
    );
  });

  it('muestra la foto del servidor cuando la nota viene de otro dispositivo', async () => {
    expect(await render({ ...createNote('n2'), photoPath: 'u1/n2.jpg' })).toBe('firmada:u1/n2.jpg');
  });

  it('no muestra nada si la nota no tiene foto', async () => {
    expect(await render(createNote('n3'))).toBeNull();
  });
});
