import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { ReminderService } from './device/reminder.service';

@Component({
  selector: 'app-root',
  imports: [IonApp, IonRouterOutlet],
  template: `
    <ion-app>
      <ion-router-outlet />
    </ion-app>
  `,
})
export class App {
  private readonly reminders = inject(ReminderService);
  private readonly router = inject(Router);

  /** Abre el detalle de la nota cuando el usuario toca su recordatorio. */
  constructor() {
    void this.reminders.onNotificationTap((noteId) => {
      void this.router.navigate(['/notes', noteId]);
    });
  }
}
