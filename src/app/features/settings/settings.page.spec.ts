import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { PermissionsService } from '../../core/permissions/permissions.service';
import { PwaInstallService } from '../../core/pwa/pwa-install.service';
import { PwaUpdateService } from '../../core/pwa/pwa-update.service';
import type { PermissionAccess } from '../../device/permission-access';
import { SettingsPage } from './settings.page';

interface UpdateMockOptions {
  isEnabled?: boolean;
  available?: boolean;
  checkResult?: boolean;
}

describe('SettingsPage', () => {
  /** Muestra la página con el estado de notificaciones, ubicación y actualizaciones indicado. */
  async function setup(
    notifications: PermissionAccess,
    location: PermissionAccess,
    updateOptions: UpdateMockOptions = {},
  ) {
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
    const updates = {
      isEnabled: updateOptions.isEnabled ?? true,
      available: signal(updateOptions.available ?? false),
      checking: signal(false),
      checkForUpdate: vi.fn(async () => updateOptions.checkResult ?? false),
      applyUpdate: vi.fn(async () => undefined),
    };
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: PermissionsService, useValue: permissions },
        { provide: PwaInstallService, useValue: { state: signal('manual'), install: vi.fn() } },
        { provide: PwaUpdateService, useValue: updates },
      ],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, updates };
  }

  /** Devuelve el texto renderizado de la página para el estado de permisos indicado. */
  async function render(notifications: PermissionAccess, location: PermissionAccess) {
    return (await setup(notifications, location)).element.textContent ?? '';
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

  it('permite buscar actualizaciones y muestra si ya está al día', async () => {
    const { fixture, element, updates } = await setup('granted', 'granted');
    const button = [...element.querySelectorAll('ion-button')].find((el) =>
      el.textContent?.includes('Buscar actualización'),
    );
    expect(button).toBeDefined();

    button?.click();
    await fixture.whenStable();

    expect(updates.checkForUpdate).toHaveBeenCalledWith(true);
    expect(element.textContent).toContain('Ya tienes la versión más reciente.');
  });

  it('ofrece reiniciar cuando hay una versión nueva descargada', async () => {
    const { element, updates } = await setup('granted', 'granted', { available: true });

    expect(element.textContent).toContain('Nueva versión');
    const restartButton = [...element.querySelectorAll('ion-button')].find((el) =>
      el.textContent?.includes('Reiniciar ahora'),
    );
    expect(restartButton).toBeDefined();

    restartButton?.click();
    expect(updates.applyUpdate).toHaveBeenCalledTimes(1);
  });
});
