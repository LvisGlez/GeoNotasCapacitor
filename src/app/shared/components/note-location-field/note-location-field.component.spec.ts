import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocationService } from '../../../device/location.service';
import { createNote, type GeoPoint, type Note } from '../../../domain/models/note';
import { NoteLocationFieldComponent } from './note-location-field.component';

class FakeLocationService {
  readonly getCurrentPosition = vi.fn<() => Promise<GeoPoint>>();
}

describe('NoteLocationFieldComponent', () => {
  let location: FakeLocationService;

  beforeEach(async () => {
    location = new FakeLocationService();

    await TestBed.configureTestingModule({
      imports: [NoteLocationFieldComponent],
      providers: [provideIonicAngular(), { provide: LocationService, useValue: location }],
    }).compileComponents();
  });

  /** Crea el componente con la nota indicada. */
  async function render(note: Note): Promise<ComponentFixture<NoteLocationFieldComponent>> {
    const fixture = TestBed.createComponent(NoteLocationFieldComponent);
    fixture.componentRef.setInput('note', note);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  /** Devuelve los textos de los botones visibles. */
  function buttonLabels(fixture: ComponentFixture<NoteLocationFieldComponent>): string[] {
    const element = fixture.nativeElement as HTMLElement;
    return Array.from(element.querySelectorAll('ion-button')).map(
      (button) => button.textContent?.trim() ?? '',
    );
  }

  /** Registra todo lo que emite el componente. */
  function collect(fixture: ComponentFixture<NoteLocationFieldComponent>): Partial<Note>[] {
    const emitted: Partial<Note>[] = [];
    fixture.componentInstance.changed.subscribe((changes) => emitted.push(changes));
    return emitted;
  }

  it('muestra solo Usar mi ubicación si la nota no tiene ubicación', async () => {
    const fixture = await render(createNote('n1'));

    expect(buttonLabels(fixture)).toEqual(['Usar mi ubicación']);
    expect((fixture.nativeElement as HTMLElement).querySelector('.coordinates')).toBeNull();
  });

  it('muestra las coordenadas y los botones Actualizar y Quitar si hay ubicación', async () => {
    const fixture = await render({ ...createNote('n1'), latitude: 19.4326, longitude: -99.1332 });

    const coordinates = (fixture.nativeElement as HTMLElement).querySelector('.coordinates');
    expect(coordinates?.textContent?.trim()).toBe('19.43260, -99.13320');
    expect(buttonLabels(fixture)).toEqual(['Actualizar', 'Quitar']);
  });

  it('emite la latitud y la longitud de la ubicación actual', async () => {
    location.getCurrentPosition.mockResolvedValue({ latitude: 19.4326, longitude: -99.1332 });
    const fixture = await render(createNote('n1'));
    const emitted = collect(fixture);

    await fixture.componentInstance.useCurrentLocation();

    expect(emitted).toEqual([{ latitude: 19.4326, longitude: -99.1332 }]);
    expect(fixture.componentInstance.errorMessage()).toBeNull();
  });

  it('muestra un indicador y desactiva los botones mientras obtiene la ubicación', async () => {
    let resolvePosition: (point: GeoPoint) => void = () => undefined;
    location.getCurrentPosition.mockReturnValue(
      new Promise<GeoPoint>((resolve) => (resolvePosition = resolve)),
    );
    const fixture = await render(createNote('n1'));
    const element = fixture.nativeElement as HTMLElement;

    const pending = fixture.componentInstance.useCurrentLocation();
    fixture.detectChanges();

    expect(element.textContent).toContain('Obteniendo ubicación…');
    expect(element.querySelector('ion-spinner')).not.toBeNull();
    const button = element.querySelector('ion-button') as { disabled?: boolean } | null;
    expect(button?.disabled).toBe(true);

    resolvePosition({ latitude: 1, longitude: 2 });
    await pending;
    fixture.detectChanges();

    expect(element.textContent).not.toContain('Obteniendo ubicación…');
    expect(fixture.componentInstance.busy()).toBe(false);
  });

  it('emite latitud y longitud en null al quitar la ubicación', async () => {
    const fixture = await render({ ...createNote('n1'), latitude: 19.4326, longitude: -99.1332 });
    const emitted = collect(fixture);

    fixture.componentInstance.clearLocation();

    expect(emitted).toEqual([{ latitude: null, longitude: null }]);
  });

  it('muestra un mensaje y no emite nada si se niega el permiso', async () => {
    location.getCurrentPosition.mockRejectedValue(
      new Error('Location permission request was denied.'),
    );
    const fixture = await render(createNote('n1'));
    const emitted = collect(fixture);

    await fixture.componentInstance.useCurrentLocation();
    fixture.detectChanges();

    expect(emitted).toHaveLength(0);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Permite el acceso a la ubicación en Ajustes.',
    );
  });
});
