import {
  type EnvironmentProviders,
  inject,
  isDevMode,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { Capacitor } from '@capacitor/core';
import { ReminderService } from '../../device/reminder.service';
import { PwaInstallService } from './pwa-install.service';
import { PwaUpdateService } from './pwa-update.service';
import { WebReminderService } from './web-reminder.service';

/** Configura la PWA. En Android no agrega nada: Capacitor ya sirve la app y maneja las notificaciones. */
export function providePwa(): EnvironmentProviders {
  if (Capacitor.isNativePlatform()) return makeEnvironmentProviders([]);
  return makeEnvironmentProviders([
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerImmediately',
      updateViaCache: 'none',
    }),
    WebReminderService,
    { provide: ReminderService, useExisting: WebReminderService },
    provideAppInitializer(() => {
      inject(PwaUpdateService).start();
      inject(PwaInstallService).start();
      inject(WebReminderService).start();
    }),
  ]);
}
