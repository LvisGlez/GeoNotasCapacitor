import { Injectable, inject } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { ToastController } from '@ionic/angular';
import { filter } from 'rxjs';

/** Avisa cuando el service worker tiene lista una versión nueva de la PWA. */
@Injectable({ providedIn: 'root' })
export class PwaUpdateService {
  private readonly updates = inject(SwUpdate);
  private readonly toasts = inject(ToastController);

  /** Escucha las versiones nuevas; no hace nada si el service worker está desactivado. */
  start(): void {
    if (!this.updates.isEnabled) return;
    this.updates.versionUpdates
      .pipe(filter((event) => event.type === 'VERSION_READY'))
      .subscribe(() => void this.promptReload('Hay una nueva versión de GeoNotas.'));
    this.updates.unrecoverable.subscribe(
      () => void this.promptReload('GeoNotas necesita recargarse para seguir funcionando.'),
    );
    // Una app instalada puede quedarse abierta días; se revisa cada vez que vuelve al frente.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.updates.checkForUpdate().catch(() => undefined);
      }
    });
  }

  /** Muestra un aviso con un botón que recarga la app con la versión nueva. */
  private async promptReload(message: string): Promise<void> {
    const toast = await this.toasts.create({
      message,
      position: 'bottom',
      buttons: [{ text: 'Recargar', handler: () => document.location.reload() }],
    });
    await toast.present();
  }
}
