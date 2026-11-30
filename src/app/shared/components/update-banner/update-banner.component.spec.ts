import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { PwaUpdateService } from '../../../core/pwa/pwa-update.service';
import { UpdateBannerComponent } from './update-banner.component';

describe('UpdateBannerComponent', () => {
  /** Crea el aviso con el estado de disponibilidad indicado y devuelve el fixture y el mock. */
  async function render(initialAvailable: boolean) {
    const available = signal(initialAvailable);
    const applyUpdate = vi.fn(async () => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        { provide: PwaUpdateService, useValue: { available, applyUpdate } },
      ],
    });
    const fixture = TestBed.createComponent(UpdateBannerComponent);
    await fixture.whenStable();
    return { fixture, available, applyUpdate };
  }

  it('no se muestra si no hay una actualización lista', async () => {
    const { fixture } = await render(false);

    expect((fixture.nativeElement as HTMLElement).querySelector('.update-banner')).toBeNull();
  });

  it('muestra el aviso y reinicia la app al tocar el botón', async () => {
    const { fixture, applyUpdate } = await render(true);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Hay una nueva versión de GeoNotas lista.');
    const button = element.querySelector('ion-button');
    button?.click();

    expect(applyUpdate).toHaveBeenCalledTimes(1);
  });
});
