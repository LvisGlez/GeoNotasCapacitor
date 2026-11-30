import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MapsLauncherService } from '../../../device/maps-launcher.service';
import { createNote, type GeoPoint, type Note } from '../../../domain/models/note';
import { NoteLocationComponent } from './note-location.component';

class FakeMapsLauncherService {
  readonly open = vi.fn<(point: GeoPoint, label?: string) => void>();
}

describe('NoteLocationComponent', () => {
  let maps: FakeMapsLauncherService;

  beforeEach(async () => {
    maps = new FakeMapsLauncherService();

    await TestBed.configureTestingModule({
      imports: [NoteLocationComponent],
      providers: [provideIonicAngular(), { provide: MapsLauncherService, useValue: maps }],
    }).compileComponents();
  });

  /** Crea el componente con la nota indicada. */
  function render(note: Note): ComponentFixture<NoteLocationComponent> {
    const fixture = TestBed.createComponent(NoteLocationComponent);
    fixture.componentRef.setInput('note', note);
    fixture.detectChanges();
    return fixture;
  }

  /** Devuelve el texto visible del componente. */
  function text(fixture: ComponentFixture<NoteLocationComponent>): string {
    return (fixture.nativeElement as HTMLElement).textContent?.trim() ?? '';
  }

  it('no muestra nada si la nota no tiene ubicación', () => {
    const fixture = render(createNote('n1'));

    expect(text(fixture)).toBe('');
    expect((fixture.nativeElement as HTMLElement).querySelector('ion-button')).toBeNull();
  });

  it('muestra las coordenadas con el formato del pipe', () => {
    const fixture = render({ ...createNote('n1'), latitude: 19.432608, longitude: -99.133209 });

    expect(text(fixture)).toContain('19.43261, -99.13321');
    expect(text(fixture)).toContain('Abrir en mapas');
  });

  it('abre la app de mapas con las coordenadas y el título de la nota', () => {
    const note = { ...createNote('n1'), title: 'Oficina', latitude: 19.4, longitude: -99.1 };
    const fixture = render(note);

    (fixture.nativeElement as HTMLElement).querySelector('ion-button')?.click();

    expect(maps.open).toHaveBeenCalledWith({ latitude: 19.4, longitude: -99.1 }, 'Oficina');
  });

  it('usa "Nota" como etiqueta si la nota no tiene título', () => {
    const fixture = render({ ...createNote('n1'), latitude: 19.4, longitude: -99.1 });

    fixture.componentInstance.openInMaps();

    expect(maps.open).toHaveBeenCalledWith({ latitude: 19.4, longitude: -99.1 }, 'Nota');
  });

  it('no abre mapas si la nota no tiene ubicación', () => {
    const fixture = render(createNote('n1'));

    fixture.componentInstance.openInMaps();

    expect(maps.open).not.toHaveBeenCalled();
  });

  it('muestra la vista previa del mapa y la abre en mapas al tocarla', async () => {
    const maps = { open: vi.fn() };
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), { provide: MapsLauncherService, useValue: maps }],
    });
    const fixture = TestBed.createComponent(NoteLocationComponent);
    fixture.componentRef.setInput('note', {
      ...createNote('n1'),
      title: 'Parcela norte',
      latitude: 19.4,
      longitude: -99.1,
    });
    await fixture.whenStable();

    const map = (fixture.nativeElement as HTMLElement).querySelector('app-map-preview button');
    (map as HTMLElement).click();

    expect(maps.open).toHaveBeenCalledWith({ latitude: 19.4, longitude: -99.1 }, 'Parcela norte');
  });

  it('no muestra el mapa si la nota no tiene ubicación', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        { provide: MapsLauncherService, useValue: { open: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(NoteLocationComponent);
    fixture.componentRef.setInput('note', createNote('n1'));
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('app-map-preview')).toBeNull();
  });
});
