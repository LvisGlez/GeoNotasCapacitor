import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Hora actual como signal, para que lo que depende de ella (como los vencimientos) cambie solo. */
@Injectable({ providedIn: 'root' })
export class ClockService {
  readonly now = signal(Date.now());

  /** Actualiza la hora cada 30 segundos y al volver a la app. */
  constructor() {
    const tick = () => this.now.set(Date.now());
    const timer = setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    });
  }
}
