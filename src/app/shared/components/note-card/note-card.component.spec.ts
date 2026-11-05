import { TestBed } from '@angular/core/testing';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteCardComponent } from './note-card.component';

/** Crea el componente con la nota indicada y devuelve su elemento raíz. */
async function render(note: Note): Promise<HTMLElement> {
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
});
