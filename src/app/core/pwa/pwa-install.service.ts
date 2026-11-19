import { Injectable, inject, signal } from '@angular/core';
import { ToastController } from '@ionic/angular';

/** Evento de Chrome y Edge para mostrar su diálogo de instalación; no viene en lib.dom. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Instalada; con diálogo del navegador disponible; instalable a mano desde el menú (Safari en iPhone
 * o Mac); o sin forma conocida de instalarla (app nativa o navegador que no lo permite).
 */
export type InstallState = 'installed' | 'available' | 'manual' | 'unavailable';

const DISMISSED_KEY = 'geonotas.install.dismissed';

/** Ofrece instalar la PWA una sola vez y, ya instalada, protege los datos locales. */
@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private readonly toasts = inject(ToastController);
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private offered = false;

  readonly state = signal<InstallState>('unavailable');

  /** Escucha cuándo el navegador permite instalar; en iPhone muestra cómo hacerlo a mano. */
  start(): void {
    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.state.set('installed');
      void this.persistStorage();
    });
    if (this.isInstalled()) {
      this.state.set('installed');
      void this.persistStorage();
      return;
    }
    if (this.isIos() || this.isSafari()) this.state.set('manual');
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.state.set('available');
      void this.offer('Instala GeoNotas para abrirla como app y usarla sin conexión.', {
        text: 'Instalar',
        handler: () => void this.install(),
      });
    });
    if (this.isIos()) {
      void this.offer('Para instalar GeoNotas, toca Compartir y luego "Agregar a inicio".');
    }
  }

  /** Abre el diálogo de instalación del navegador, si está disponible. */
  async install(): Promise<void> {
    const prompt = this.deferredPrompt;
    if (!prompt) return;
    this.deferredPrompt = null;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    this.state.set(outcome === 'accepted' ? 'installed' : 'unavailable');
  }

  /** Muestra el aviso una sola vez y recuerda que ya se ofreció al cerrarlo. */
  private async offer(
    message: string,
    action?: { text: string; handler: () => void },
  ): Promise<void> {
    if (this.offered || localStorage.getItem(DISMISSED_KEY)) return;
    this.offered = true;
    const toast = await this.toasts.create({
      message,
      position: 'bottom',
      buttons: [...(action ? [action] : []), { text: 'Ahora no', role: 'cancel' }],
    });
    void toast.onDidDismiss().then(() => localStorage.setItem(DISMISSED_KEY, '1'));
    await toast.present();
  }

  /** Pide que el navegador no borre las notas y fotos sin sincronizar cuando le falte espacio. */
  private async persistStorage(): Promise<void> {
    if (navigator.storage && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  }

  /** Indica si la app ya corre instalada, fuera de una pestaña del navegador. */
  private isInstalled(): boolean {
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone;
    return window.matchMedia('(display-mode: standalone)').matches || iosStandalone === true;
  }

  /** Detecta iPhone y iPad, donde no existe el diálogo de instalación. */
  private isIos(): boolean {
    const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || iPadOs;
  }

  /** Detecta Safari en Mac, que instala desde el menú Archivo, Agregar al Dock. */
  private isSafari(): boolean {
    return /^((?!chrome|chromium|crios|fxios|edg|android).)*safari/i.test(navigator.userAgent);
  }
}
