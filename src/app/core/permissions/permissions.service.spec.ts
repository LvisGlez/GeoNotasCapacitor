import { TestBed } from '@angular/core/testing';
import { CameraService } from '../../device/camera.service';
import { LocationService } from '../../device/location.service';
import type { PermissionAccess } from '../../device/permission-access';
import { ReminderService } from '../../device/reminder.service';
import { PermissionsService } from './permissions.service';

describe('PermissionsService', () => {
  /** Crea el servicio con permisos falsos y espera la primera lectura. */
  async function create(
    notifications: PermissionAccess,
    location: PermissionAccess,
    camera: PermissionAccess = 'granted',
  ): Promise<PermissionsService> {
    TestBed.configureTestingModule({
      providers: [
        { provide: ReminderService, useValue: { checkPermission: async () => notifications } },
        { provide: LocationService, useValue: { checkPermission: async () => location } },
        { provide: CameraService, useValue: { checkPermission: async () => camera } },
      ],
    });
    const service = TestBed.inject(PermissionsService);
    await service.refresh();
    return service;
  }

  it('no marca nada pendiente si todo está permitido', async () => {
    expect((await create('granted', 'granted')).missing()).toEqual([]);
  });

  it('marca las notificaciones aunque aún no se hayan pedido', async () => {
    expect((await create('prompt', 'granted')).missing()).toEqual(['las notificaciones']);
  });

  it('no marca la ubicación sin preguntar, porque se pide al usarla, pero sí si está bloqueada', async () => {
    expect((await create('granted', 'prompt')).missing()).toEqual([]);
    TestBed.resetTestingModule();
    expect((await create('denied', 'denied', 'denied')).missing()).toEqual([
      'las notificaciones',
      'la ubicación',
      'la cámara',
    ]);
  });
});
