import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { MapsLauncherService } from '../../../device/maps-launcher.service';
import { createNote } from '../../../domain/models/note';
import { NoteLocationComponent } from './note-location.component';

describe('NoteLocationComponent', () => {
  it('abre las coordenadas de la nota en la app de mapas con su título', async () => {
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

    fixture.componentInstance.openInMaps();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('19.40000, -99.10000');
    expect(maps.open).toHaveBeenCalledWith({ latitude: 19.4, longitude: -99.1 }, 'Parcela norte');
  });
});
