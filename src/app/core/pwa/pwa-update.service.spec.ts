import { TestBed } from '@angular/core/testing';
import { SwUpdate, type UnrecoverableStateEvent, type VersionEvent } from '@angular/service-worker';
import { AlertController, type AlertOptions } from '@ionic/angular';
import { Subject } from 'rxjs';
import { PwaUpdateService } from './pwa-update.service';

describe('PwaUpdateService', () => {
  let versionUpdates: Subject<VersionEvent>;
  let unrecoverable: Subject<UnrecoverableStateEvent>;
  let checkForUpdate: ReturnType<typeof vi.fn>;
  let activateUpdate: ReturnType<typeof vi.fn>;
  let createdAlerts: {
    options: AlertOptions;
    dismiss: ReturnType<typeof vi.fn>;
    resolveDismiss: () => void;
  }[];
  let service: PwaUpdateService;
  let reloadSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_700_000_000_000);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    versionUpdates = new Subject<VersionEvent>();
    unrecoverable = new Subject<UnrecoverableStateEvent>();
    checkForUpdate = vi.fn(async () => false);
    activateUpdate = vi.fn(async () => true);
    createdAlerts = [];

    const alerts = {
      create: vi.fn(async (options: AlertOptions) => {
        let resolveDismiss!: () => void;
        const dismissed = new Promise<void>((resolve) => {
          resolveDismiss = resolve;
        });
        const record = {
          options,
          dismiss: vi.fn(async () => {
            resolveDismiss();
            return true;
          }),
          resolveDismiss,
        };
        createdAlerts.push(record);
        return {
          present: vi.fn(async () => undefined),
          dismiss: record.dismiss,
          onDidDismiss: () => dismissed,
        };
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        PwaUpdateService,
        {
          provide: SwUpdate,
          useValue: {
            isEnabled: true,
            versionUpdates,
            unrecoverable,
            checkForUpdate,
            activateUpdate,
          },
        },
        { provide: AlertController, useValue: alerts },
      ],
    });

    service = TestBed.inject(PwaUpdateService);
    reloadSpy = vi
      .spyOn(service as unknown as { reloadPage: () => void }, 'reloadPage')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('busca actualizaciones al iniciar, al volver a la app, al recuperar red y cada minuto', async () => {
    service.start();
    expect(checkForUpdate).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(10_000);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(checkForUpdate).toHaveBeenCalledTimes(2);

    // Eventos seguidos (como focus tras visibilitychange) respetan el intervalo mínimo.
    window.dispatchEvent(new Event('focus'));
    expect(checkForUpdate).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(10_000);
    window.dispatchEvent(new Event('online'));
    expect(checkForUpdate).toHaveBeenCalledTimes(3);

    await vi.advanceTimersByTimeAsync(60_000);
    expect(checkForUpdate).toHaveBeenCalledTimes(4);
  });

  it('muestra un diálogo para reiniciar cuando hay una versión lista y activa al aceptar', async () => {
    service.start();

    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'v1' },
      latestVersion: { hash: 'v2' },
    });
    await Promise.resolve();

    expect(service.available()).toBe(true);
    expect(createdAlerts).toHaveLength(1);
    expect(createdAlerts[0].options.header).toBe('Nueva versión disponible');

    const buttons = createdAlerts[0].options.buttons as {
      text: string;
      handler?: () => void;
    }[];
    const restartButton = buttons.find((button) => button.text === 'Reiniciar ahora');
    expect(restartButton).toBeDefined();

    restartButton?.handler?.();
    await Promise.resolve();
    await Promise.resolve();

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });

  it('no repite el diálogo para la misma versión, pero sí avisa si sale otra más nueva', async () => {
    service.start();

    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'v1' },
      latestVersion: { hash: 'v2' },
    });
    await Promise.resolve();
    createdAlerts[0].resolveDismiss();
    await Promise.resolve();

    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'v1' },
      latestVersion: { hash: 'v2' },
    });
    await Promise.resolve();
    expect(createdAlerts).toHaveLength(1);

    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'v1' },
      latestVersion: { hash: 'v3' },
    });
    await Promise.resolve();
    expect(createdAlerts).toHaveLength(2);
  });

  it('pide reinicio obligatorio ante un estado irrecuperable y recarga aunque activateUpdate falle', async () => {
    activateUpdate.mockRejectedValueOnce(new Error('fallo'));
    service.start();

    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'hash mismatch' });
    await Promise.resolve();

    expect(service.available()).toBe(true);
    expect(createdAlerts[0].options.header).toBe('Reinicio necesario');
    expect(createdAlerts[0].options.backdropDismiss).toBe(false);

    await service.applyUpdate();
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  });
});
