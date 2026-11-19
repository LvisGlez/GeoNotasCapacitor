import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { PermissionsService } from '../../core/permissions/permissions.service';
import { PwaInstallService } from '../../core/pwa/pwa-install.service';
import type { PermissionAccess } from '../../device/permission-access';
import { SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  /** Muestra la página con el estado de notificaciones y ubicación indicado y devuelve su texto. */
  async function render(notifications: PermissionAccess, location: PermissionAccess) {
    const notificationsAccess = signal(notifications);
    const locationAccess = signal(location);
    const permissions = {
      isNative: false,
      notifications: notificationsAccess,
      locationAccess,
      cameraAccess: signal<PermissionAccess>('granted'),
      missing: computed(() => [
        ...(notificationsAccess() === 'granted' ? [] : ['las notificaciones']),
        ...(locationAccess() === 'denied' ? ['la ubicación'] : []),
      ]),
      refresh: async () => undefined,
      enableNotifications: vi.fn(),
      enableLocation: vi.fn(),
      sendTestNotification: vi.fn(async () => true),
    };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: PermissionsService, useValue: permissions },
        { provide: PwaInstallService, useValue: { state: signal('manual'), install: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('dice qué falta activar y ofrece activar las notificaciones', async () => {
    const text = await render('prompt', 'denied');

    expect(text).toContain('Falta activar las notificaciones y la ubicación');
    expect(text).toContain('Activar notificaciones');
    expect(text).toContain('Bloqueado');
  });

  it('da los pasos para desbloquear las notificaciones', async () => {
    const text = await render('denied', 'granted');

    expect(text).toContain('Están bloqueadas. Para activarlas');
    expect(text).toContain('permite las notificaciones');
    expect(text).toContain('Ya lo cambié, revisar de nuevo');
  });

  it('confirma cuando todo está listo y permite probar las notificaciones', async () => {
    const text = await render('granted', 'granted');

    expect(text).toContain('Todo listo');
    expect(text).toContain('Probar notificación');
    expect(text).toContain('Agregar a inicio');
  });
});
