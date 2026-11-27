import { Component, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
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
import {
  add,
  alarmOutline,
  cameraOutline,
  locationOutline,
  logOutOutline,
  syncOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/auth/auth.service';
import type { NoteFilter } from '../../../domain/models/note';
import { NoteCardComponent } from '../../../shared/components/note-card/note-card.component';
import { NotesStore } from '../state/notes.store';

/** Filtros que se activan con un chip. */
export type FilterKey = keyof Omit<NoteFilter, 'query'>;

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
    IonChip,
    IonLabel,
  ],
  templateUrl: './notes-list.page.html',
  styles: `
    .filters {
      --padding-start: 8px;
      --padding-end: 8px;
      --min-height: 44px;
    }
    .empty-state p,
    .no-results p {
      margin: 4px 0;
      color: var(--ion-color-medium);
    }
    .no-results p:first-child {
      font-weight: 600;
      color: var(--ion-text-color);
    }
  `,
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
    addIcons({ add, alarmOutline, cameraOutline, locationOutline, logOutOutline, syncOutline });
    effect(() => {
      const error = this.store.lastError();
      if (error) untracked(() => void this.showSyncError(error));
    });
  }

  /** Activa o desactiva un filtro de foto, ubicación o recordatorio. */
  toggleFilter(key: FilterKey): void {
    this.store.updateFilter({ [key]: !this.store.filter()[key] });
  }

  /** Quita la búsqueda por texto y todos los filtros. */
  clearFilters(): void {
    this.store.updateFilter({
      query: '',
      withPhoto: false,
      withLocation: false,
      withReminder: false,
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
