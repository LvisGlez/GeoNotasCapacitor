import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { LocationService } from '../../../device/location.service';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteLocationFieldComponent } from './note-location-field.component';

describe('NoteLocationFieldComponent', () => {
  const location = { getCurrentPosition: vi.fn() };

  /** Crea el campo con una nota vacía y junta lo que emite. */
  async function render(): Promise<
    [ComponentFixture<NoteLocationFieldComponent>, Partial<Note>[]]
  > {
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), { provide: LocationService, useValue: location }],
    });
    const fixture = TestBed.createComponent(NoteLocationFieldComponent);
    fixture.componentRef.setInput('note', createNote('n1'));
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));
    await fixture.whenStable();
    return [fixture, emitted];
  }

  it('emite la ubicación actual', async () => {
    location.getCurrentPosition.mockResolvedValueOnce({ latitude: 19.4, longitude: -99.1 });
    const [fixture, emitted] = await render();

    await fixture.componentInstance.useCurrentLocation();

    expect(emitted).toEqual([{ latitude: 19.4, longitude: -99.1 }]);
  });

  it('avisa cuando se niega el permiso de ubicación', async () => {
    location.getCurrentPosition.mockRejectedValueOnce(new Error('User denied Geolocation'));
    const [fixture, emitted] = await render();

    await fixture.componentInstance.useCurrentLocation();
    await fixture.whenStable();

    expect(emitted).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Permite el acceso a tu ubicación',
    );
  });

  it('quita la ubicación', async () => {
    const [fixture, emitted] = await render();

    fixture.componentInstance.clearLocation();

    expect(emitted).toEqual([{ latitude: null, longitude: null }]);
  });
});
