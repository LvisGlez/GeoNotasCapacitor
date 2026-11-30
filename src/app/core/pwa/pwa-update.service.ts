import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { AlertController } from '@ionic/angular';
import { filter } from 'rxjs';

const CHECK_INTERVAL_MS = 60_000;
const MIN_CHECK_GAP_MS = 5_000;

/** Avisa cuando el service worker tiene lista una versión nueva de la PWA y permite reiniciar. */
@Injectable({ providedIn: 'root' })
export class PwaUpdateService {
  private readonly updates = inject(SwUpdate, { optional: true });
  private readonly alerts = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);

  readonly isEnabled = this.updates?.isEnabled ?? false;
  readonly available = signal(false);
  readonly checking = signal(false);

  private started = false;
  private reloading = false;
  private lastCheckAt = 0;
  private lastPromptedHash: string | null = null;
  private activeAlert: HTMLIonAlertElement | null = null;

  /** Empieza a escuchar actualizaciones y las busca al abrir, al volver y periódicamente. */
  start(): void {
    if (this.started || !this.updates?.isEnabled) return;
    this.started = true;

    const versionSub = this.updates.versionUpdates
      .pipe(filter((event) => event.type === 'VERSION_READY'))
      .subscribe((event) => {
        this.available.set(true);
        if (event.latestVersion.hash !== this.lastPromptedHash) {
          this.lastPromptedHash = event.latestVersion.hash;
          void this.promptRestart(false);
        }
      });

    const unrecoverableSub = this.updates.unrecoverable.subscribe(() => {
      this.available.set(true);
      void this.promptRestart(true);
    });

    const checkIfVisible = () => {
      if (document.visibilityState === 'visible') void this.checkForUpdate();
    };
    const checkOnOnline = () => void this.checkForUpdate();

    document.addEventListener('visibilitychange', checkIfVisible);
    window.addEventListener('focus', checkIfVisible);
    window.addEventListener('pageshow', checkIfVisible);
    window.addEventListener('online', checkOnOnline);

    const timer = setInterval(checkIfVisible, CHECK_INTERVAL_MS);

    this.destroyRef.onDestroy(() => {
      versionSub.unsubscribe();
      unrecoverableSub.unsubscribe();
      document.removeEventListener('visibilitychange', checkIfVisible);
      window.removeEventListener('focus', checkIfVisible);
      window.removeEventListener('pageshow', checkIfVisible);
      window.removeEventListener('online', checkOnOnline);
      clearInterval(timer);
    });

    // Revisa enseguida al iniciar para no esperar al ciclo inactivo del service worker.
    void this.checkForUpdate(true);
  }

  /** Consulta al servidor si existe una versión nueva; devuelve si encontró y preparó una. */
  async checkForUpdate(force = false): Promise<boolean> {
    if (!this.updates?.isEnabled) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const now = Date.now();
    if (!force && now - this.lastCheckAt < MIN_CHECK_GAP_MS) return false;

    this.lastCheckAt = now;
    this.checking.set(true);
    try {
      return await this.updates.checkForUpdate();
    } catch {
      return false;
    } finally {
      this.checking.set(false);
    }
  }

  /** Activa la actualización pendiente en el service worker y recarga la aplicación. */
  async applyUpdate(): Promise<void> {
    if (this.reloading) return;
    this.reloading = true;
    try {
      await this.updates?.activateUpdate();
    } catch {
      // Si ya estaba activa o el canal falló, recargar igualmente aplica la última versión.
    }
    this.reloadPage();
  }

  /** Muestra un diálogo claro avisando que hay una versión nueva y ofrece reiniciar. */
  async promptRestart(unrecoverable = false): Promise<void> {
    if (this.activeAlert) {
      if (!unrecoverable) return;
      await this.activeAlert.dismiss();
    }
    const alert = await this.alerts.create({
      header: unrecoverable ? 'Reinicio necesario' : 'Nueva versión disponible',
      message: unrecoverable
        ? 'GeoNotas necesita reiniciarse para seguir funcionando correctamente.'
        : 'Hay una actualización de GeoNotas lista. Reinicia la app para usar la versión más reciente.',
      backdropDismiss: !unrecoverable,
      buttons: [
        ...(unrecoverable ? [] : [{ text: 'Después', role: 'cancel' }]),
        {
          text: 'Reiniciar ahora',
          handler: () => {
            void this.applyUpdate();
          },
        },
      ],
    });
    this.activeAlert = alert;
    void alert.onDidDismiss().then(() => {
      if (this.activeAlert === alert) this.activeAlert = null;
    });
    await alert.present();
  }

  /** Recarga la ventana actual para cargar los archivos de la nueva versión. */
  protected reloadPage(): void {
    document.location.reload();
  }
}
