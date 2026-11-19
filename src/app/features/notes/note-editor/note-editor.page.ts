import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonRouterLink,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { documentTextOutline } from 'ionicons/icons';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteLocationFieldComponent } from '../../../shared/components/note-location-field/note-location-field.component';
import { NotePhotoFieldComponent } from '../../../shared/components/note-photo-field/note-photo-field.component';
import { NoteReminderFieldComponent } from '../../../shared/components/note-reminder-field/note-reminder-field.component';
import { NotesStore } from '../state/notes.store';

@Component({
  selector: 'app-note-editor',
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
    IonInput,
    IonTextarea,
    IonIcon,
    IonSpinner,
    NotePhotoFieldComponent,
    NoteLocationFieldComponent,
    NoteReminderFieldComponent,
  ],
  templateUrl: './note-editor.page.html',
  styleUrl: './note-editor.page.scss',
})
export class NoteEditorPage {
  private readonly store = inject(NotesStore);
  private readonly nav = inject(NavController);

  readonly id = input<string>();
  readonly draft = signal<Note | null>(null);

  protected readonly isNew = computed(() => !this.id());
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Carga la nota una sola vez, para que una sincronización no borre lo que se está escribiendo. */
  constructor() {
    addIcons({ documentTextOutline });
    effect(() => {
      const id = this.id();
      const note = id ? this.store.findById(id) : createNote(crypto.randomUUID());
      if (note && untracked(this.draft) === null) this.draft.set(note);
    });
  }

  /** Combina cambios en la nota en edición; lo usan también los campos de foto, ubicación y recordatorio. */
  patch(changes: Partial<Note>): void {
    this.draft.update((note) => (note ? { ...note, ...changes } : note));
  }

  /** Guarda la nota y regresa a la lista; si falta el título muestra el error. */
  async save(): Promise<void> {
    const note = this.draft();
    if (!note || this.saving()) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.store.save(note);
      await this.nav.navigateBack('/notes');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No se pudo guardar la nota.');
    } finally {
      this.saving.set(false);
    }
  }
}
