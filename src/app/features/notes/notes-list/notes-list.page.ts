import { Component, inject } from '@angular/core';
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
  IonRouterLink,
  IonSearchbar,
  IonTitle,
  IonToolbar,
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
    NoteCardComponent,
  ],
  templateUrl: './notes-list.page.html',
})
export class NotesListPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly store = inject(NotesStore);

  /** Registra los iconos que usa la página. */
  constructor() {
    addIcons({ add, logOutOutline, syncOutline });
  }

  /** Cierra la sesión y vuelve al login. */
  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
