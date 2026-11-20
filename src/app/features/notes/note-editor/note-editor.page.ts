import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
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
  ],
  templateUrl: './note-editor.page.html',
})
export class NoteEditorPage implements OnInit {
  private readonly store = inject(NotesStore);
  private readonly router = inject(Router);

  readonly id = input<string>();

  protected readonly isNew = computed(() => !this.id());
  readonly draft = signal<Note>(createNote(crypto.randomUUID()));
  readonly errorMessage = signal<string | null>(null);

  /** Carga la nota existente una sola vez o inicializa una nueva. */
  ngOnInit(): void {
    const noteId = this.id();
    if (noteId) {
      const existing = this.store.findById(noteId);
      if (existing) {
        this.draft.set({ ...existing });
        return;
      }
      this.draft.set(createNote(noteId));
    }
  }

  /** Aplica cambios parciales a la nota en edición. */
  patch(changes: Partial<Note>): void {
    this.draft.update((current) => ({ ...current, ...changes }));
  }

  /** Guarda la nota en el almacén y regresa a la lista de notas. */
  async save(): Promise<void> {
    this.errorMessage.set(null);
    const noteToSave = this.draft();
    if (!noteToSave.title.trim()) {
      this.errorMessage.set('La nota necesita un título.');
      return;
    }

    try {
      await this.store.save(noteToSave);
      await this.router.navigateByUrl('/notes');
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error ? error.message : 'Error al guardar la nota.',
      );
    }
  }
}
