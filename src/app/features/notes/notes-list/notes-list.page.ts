import { Component, effect, inject, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonNote,
  IonProgressBar,
  IonRefresher,
  IonRefresherContent,
  IonRouterLink,
  IonSearchbar,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, logOutOutline, syncOutline } from 'ionicons/icons';
import { AuthService } from '../../../core/auth/auth.service';
import { NoteCardComponent } from '../../../shared/components/note-card/note-card.component';
import { NotesStore } from '../state/notes.store';

@Component({
  selector: 'app-notes-list',
  imports: [
    RouterLink,
    IonRouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonSearchbar,
    IonContent,
    IonList,
    IonItem,
    IonNote,
    IonFab,
    IonFabButton,
    IonProgressBar,
    IonRefresher,
    IonRefresherContent,
    NoteCardComponent,
  ],
  templateUrl: './notes-list.page.html',
})
export class NotesListPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastCtrl = inject(ToastController);
  protected readonly store = inject(NotesStore);

  /** Registra los iconos y avisa con un toast cuando falla la sincronización. */
  constructor() {
    addIcons({ add, logOutOutline, syncOutline });
    effect(() => {
      const error = this.store.lastError();
      if (error) untracked(() => void this.showSyncError(error));
    });
  }

  /** Sincroniza al deslizar hacia abajo y cierra el refresher al terminar. */
  async refresh(event: RefresherCustomEvent): Promise<void> {
    try {
      await this.store.sync();
    } finally {
      await event.target.complete();
    }
  }

  /** Muestra el error de sincronización con un botón para reintentar. */
  private async showSyncError(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      header: 'No se pudo sincronizar',
      message,
      color: 'danger',
      duration: 5000,
      position: 'bottom',
      buttons: [{ text: 'Reintentar', handler: () => void this.store.sync() }],
    });
    await toast.present();
  }

  /** Cierra la sesión y vuelve al login. */
  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
