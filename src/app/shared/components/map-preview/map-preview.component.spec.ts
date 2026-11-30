import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { describe, expect, it, vi } from 'vitest';
import { MapPreviewComponent } from './map-preview.component';

describe('MapPreviewComponent', () => {
  /** Crea el mapa en el punto indicado. */
  async function render() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(MapPreviewComponent);
    fixture.componentRef.setInput('point', { latitude: 22.22538, longitude: -102.30951 });
    await fixture.whenStable();
    return fixture;
  }

  it('muestra las teselas, el marcador y la atribución de OpenStreetMap', async () => {
    const element = (await render()).nativeElement as HTMLElement;

    expect(element.querySelectorAll('img')).toHaveLength(15);
    expect(element.querySelector('.marker')).not.toBeNull();
    expect(element.textContent).toContain('© OpenStreetMap');
  });

  it('avisa cuando se toca el mapa', async () => {
    const fixture = await render();
    const pressed = vi.fn();
    fixture.componentInstance.pressed.subscribe(pressed);

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(pressed).toHaveBeenCalledTimes(1);
  });

  it('oculta una tesela que no se pudo cargar', async () => {
    const element = (await render()).nativeElement as HTMLElement;
    const img = element.querySelector('img') as HTMLImageElement;

    img.dispatchEvent(new Event('error'));

    expect(img.style.visibility).toBe('hidden');
  });
});
