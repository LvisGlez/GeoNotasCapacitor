import { Component, computed, input } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

@Component({
  selector: 'app-note-editor',
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent],
  templateUrl: './note-editor.page.html',
})
export class NoteEditorPage {
  readonly id = input<string>();

  protected readonly isNew = computed(() => !this.id());
}
