import { Component, computed, inject } from '@angular/core';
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
  IonRouterLink,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add,
  alarmOutline,
  alertCircleOutline,
  imageOutline,
  locationOutline,
  logOutOutline,
  mapOutline,
  searchOutline,
  settingsOutline,
  syncOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import { NoteCardComponent } from '../../../shared/components/note-card/note-card.component';
import { OfflineBannerComponent } from '../../../shared/components/offline-banner/offline-banner.component';
import { PermissionsBannerComponent } from '../../../shared/components/permissions-banner/permissions-banner.component';
import { UpdateBannerComponent } from '../../../shared/components/update-banner/update-banner.component';
import { NotesStore } from '../state/notes.store';
import { describeSyncError } from '../state/sync-error';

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
    IonFab,
    IonFabButton,
    NoteCardComponent,
    OfflineBannerComponent,
    PermissionsBannerComponent,
    UpdateBannerComponent,
  ],
  templateUrl: './notes-list.page.html',
  styleUrl: './notes-list.page.scss',
})
export class NotesListPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly store = inject(NotesStore);
  protected readonly permissions = inject(PermissionsService);
  protected readonly syncError = computed(() => {
    const error = this.store.lastError();
    return error ? describeSyncError(error) : null;
  });
  protected readonly overdueCount = computed(() => this.store.reminderGroups().overdue.length);

  /** Registra los iconos que usa la página. */
  constructor() {
    addIcons({
      add,
      alarmOutline,
      alertCircleOutline,
      imageOutline,
      locationOutline,
      logOutOutline,
      mapOutline,
      searchOutline,
      settingsOutline,
      syncOutline,
    });
  }

  /** Cierra la sesión y vuelve al login. */
  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
