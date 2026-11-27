import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonRouterLink,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NoteLocationComponent } from '../../../shared/components/note-location/note-location.component';
import { NotePhotoComponent } from '../../../shared/components/note-photo/note-photo.component';
import { NotesStore } from '../state/notes.store';

@Component({
  selector: 'app-note-detail',
  imports: [
    DatePipe,
    RouterLink,
    IonRouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonTitle,
    IonContent,
    NotePhotoComponent,
    NoteLocationComponent,
  ],
  templateUrl: './note-detail.page.html',
  styles: `
    .note-detail {
      h1 {
        margin-top: 0;
        font-size: 1.4rem;
        font-weight: 700;
      }
      .updated-at {
        font-size: 0.85rem;
        color: var(--ion-color-medium);
      }
      .content {
        font-size: 1rem;
        line-height: 1.5;
        white-space: pre-wrap;
      }
    }
  `,
})
export class NoteDetailPage {
  private readonly store = inject(NotesStore);
  private readonly router = inject(Router);
  private readonly alertCtrl = inject(AlertController);

  readonly id = input.required<string>();

  readonly note = computed(() => this.store.findById(this.id()));

  /** Solicita confirmación y elimina la nota actual. */
  async remove(): Promise<void> {
    const currentNote = this.note();
    if (!currentNote) return;

    const alert = await this.alertCtrl.create({
      header: 'Eliminar nota',
      message: '¿Deseas eliminar esta nota?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: async () => {
            await this.store.remove(currentNote.id);
            await this.router.navigateByUrl('/notes');
          },
        },
      ],
    });

    await alert.present();
  }
}
