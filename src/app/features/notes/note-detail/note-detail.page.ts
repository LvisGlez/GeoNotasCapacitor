import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonRouterLink,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { NoteCardComponent } from '../../../shared/components/note-card/note-card.component';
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
    NoteCardComponent,
  ],
  templateUrl: './note-detail.page.html',
})
export class NoteDetailPage {
  private readonly store = inject(NotesStore);

  readonly id = input.required<string>();

  protected readonly note = computed(() => this.store.findById(this.id()));
}
