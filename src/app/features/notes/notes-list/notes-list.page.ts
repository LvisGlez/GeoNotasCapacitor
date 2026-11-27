import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AlertController,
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
  private readonly alertCtrl = inject(AlertController);
  protected readonly store = inject(NotesStore);
  readonly signingOut = signal(false);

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

  /** Sincroniza, confirma si se perderán cambios, borra los datos locales y cierra la sesión. */
  async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    try {
      await this.store.sync();
      if ((await this.store.hasPendingChanges()) && !(await this.confirmDiscardPending())) return;
      await this.store.clearLocalData();
      await this.auth.signOut();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch {
      await this.showToast('No se pudo cerrar la sesión. Intenta de nuevo.');
    } finally {
      this.signingOut.set(false);
    }
  }

  /** Pregunta si se cierra la sesión aunque se pierdan las notas sin sincronizar. */
  private async confirmDiscardPending(): Promise<boolean> {
    const alert = await this.alertCtrl.create({
      header: 'Cambios sin sincronizar',
      message:
        'Hay notas que todavía no se subieron al servidor. Si cierras sesión ahora, se perderán.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Cerrar sesión', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'destructive';
  }

  /** Muestra un mensaje breve en la parte inferior. */
  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 3000, position: 'bottom' });
    await toast.present();
  }
}
