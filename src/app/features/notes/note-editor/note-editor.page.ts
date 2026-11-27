import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { createNote, type Note } from '../../../domain/models/note';
import { NoteLocationFieldComponent } from '../../../shared/components/note-location-field/note-location-field.component';
import { NoteReminderFieldComponent } from '../../../shared/components/note-reminder-field/note-reminder-field.component';
import { NotePhotoFieldComponent } from '../../../shared/components/note-photo-field/note-photo-field.component';
import { NotesStore } from '../state/notes.store';

@Component({
  selector: 'app-note-editor',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonTextarea,
    IonText,
    NotePhotoFieldComponent,
    NoteLocationFieldComponent,
    NoteReminderFieldComponent,
  ],
  templateUrl: './note-editor.page.html',
})
export class NoteEditorPage {
  private readonly store = inject(NotesStore);
  private readonly router = inject(Router);
  private readonly loaded = signal(false);

  readonly id = input<string>();

  protected readonly isNew = computed(() => !this.id());
  protected readonly ready = computed(() => this.isNew() || this.loaded());
  readonly draft = signal<Note>(createNote(crypto.randomUUID()));
  readonly errorMessage = signal<string | null>(null);

  /** Copia la nota existente en draft una sola vez, cuando el store ya la tiene cargada. */
  constructor() {
    effect(() => {
      const noteId = this.id();
      if (!noteId || this.loaded()) return;
      const existing = this.store.findById(noteId);
      if (existing) {
        this.draft.set({ ...existing });
        this.loaded.set(true);
      }
    });
  }

  /** Aplica cambios parciales a la nota en edición. */
  patch(changes: Partial<Note>): void {
    this.draft.update((current) => ({ ...current, ...changes }));
  }

  /** Guarda la nota en el almacén y regresa a la lista de notas. */
  async save(): Promise<void> {
    this.errorMessage.set(null);
    if (!this.ready()) return;
    const noteToSave = this.draft();
    if (!noteToSave.title.trim()) {
      this.errorMessage.set('La nota necesita un título.');
      return;
    }

    try {
      await this.store.save(noteToSave);
      await this.router.navigateByUrl('/notes');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Error al guardar la nota.');
    }
  }
}
