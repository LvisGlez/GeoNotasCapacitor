import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { CameraService } from '../../../device/camera.service';
import { GetPhotoUrlUseCase } from '../../../domain/use-cases/get-photo-url.use-case';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteCardComponent } from './note-card.component';

/** Crea el componente con la nota indicada y devuelve su elemento raíz. */
async function render(note: Note): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: [
      provideIonicAngular(),
      {
        provide: CameraService,
        useValue: { getDisplayUrl: (path: string) => Promise.resolve(`https://local/${path}`) },
      },
      { provide: GetPhotoUrlUseCase, useValue: { execute: () => Promise.resolve('https://x') } },
    ],
  });
  const fixture = TestBed.createComponent(NoteCardComponent);
  fixture.componentRef.setInput('note', note);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('NoteCardComponent', () => {
  it('muestra el título, el contenido y las coordenadas de la nota', async () => {
    const element = await render({
      ...createNote('n1'),
      title: 'Muestreo de suelo',
      content: 'Parcela norte',
      latitude: 19.432608,
      longitude: -99.133209,
      syncStatus: 'synced',
    });

    expect(element.querySelector('h2')?.textContent).toContain('Muestreo de suelo');
    expect(element.querySelector('.content')?.textContent).toContain('Parcela norte');
    expect(element.querySelector('.location')?.textContent).toContain('19.43261, -99.13321');
    expect(element.querySelector('.pending')).toBeNull();
  });

  it('indica cuando la nota está pendiente de sincronizar y no tiene título', async () => {
    const element = await render(createNote('n2'));

    expect(element.querySelector('h2')?.textContent).toContain('Sin título');
    expect(element.querySelector('.pending')?.textContent).toContain('Pendiente de sincronizar');
    expect(element.querySelector('.location')).toBeNull();
  });

  it('muestra una miniatura si la nota tiene foto', async () => {
    const element = await render({ ...createNote('n3'), localPhotoPath: 'photos/n3.jpg' });

    expect(element.querySelector('app-note-photo.thumb')).not.toBeNull();
  });

  it('no muestra miniatura si la nota no tiene foto', async () => {
    const element = await render(createNote('n4'));

    expect(element.querySelector('app-note-photo')).toBeNull();
  });

  it('muestra la fecha del recordatorio y si ya venció', async () => {
    const future = await render({ ...createNote('n5'), reminderAt: Date.now() + 86_400_000 });
    expect(future.querySelector('.reminder')?.textContent).not.toContain('vencido');

    TestBed.resetTestingModule();
    const past = await render({ ...createNote('n6'), reminderAt: Date.now() - 60_000 });
    expect(past.querySelector('.reminder')?.textContent).toContain('(vencido)');
  });
});
