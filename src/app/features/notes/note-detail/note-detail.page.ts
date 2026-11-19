import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  alarmOutline,
  cloudUploadOutline,
  documentTextOutline,
  trashOutline,
} from 'ionicons/icons';
import { NoteLocationComponent } from '../../../shared/components/note-location/note-location.component';
import { NotePhotoComponent } from '../../../shared/components/note-photo/note-photo.component';
import { NoteDatePipe } from '../../../shared/pipes/note-date.pipe';
import { ClockService } from '../../../core/time/clock.service';
import { NotesStore } from '../state/notes.store';

@Component({
  selector: 'app-note-detail',
  imports: [
    RouterLink,
    IonRouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonTitle,
    IonContent,
    IonIcon,
    NoteDatePipe,
    NotePhotoComponent,
    NoteLocationComponent,
  ],
  templateUrl: './note-detail.page.html',
  styleUrl: './note-detail.page.scss',
})
export class NoteDetailPage {
  private readonly store = inject(NotesStore);
  private readonly alerts = inject(AlertController);
  private readonly nav = inject(NavController);
  protected readonly clock = inject(ClockService);

  readonly id = input.required<string>();

  protected readonly note = computed(() => this.store.findById(this.id()));

  /** Registra los iconos de la página. */
  constructor() {
    addIcons({ alarmOutline, cloudUploadOutline, documentTextOutline, trashOutline });
  }

  /** Pide confirmación, elimina la nota y regresa a la lista. */
  async remove(): Promise<void> {
    const alert = await this.alerts.create({
      header: '¿Eliminar la nota?',
      message: 'Esta acción no se puede deshacer.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;
    await this.store.remove(this.id());
    await this.nav.navigateBack('/notes');
  }
}
