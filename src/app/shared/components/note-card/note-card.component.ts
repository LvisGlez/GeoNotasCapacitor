import { Component, input } from '@angular/core';
import type { Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';

@Component({
  selector: 'app-note-card',
  imports: [CoordinatesPipe],
  template: `
    <article class="note-card">
      <h2>{{ note().title || 'Sin título' }}</h2>
      @if (note().content) {
        <p class="content">{{ note().content }}</p>
      }
      <p class="meta">
        @if (note().latitude !== null) {
          <span class="location">{{ note() | coordinates }}</span>
        }
        @if (note().syncStatus === 'pending') {
          <span class="pending">Pendiente de sincronizar</span>
        }
      </p>
    </article>
  `,
  styles: `
    .note-card {
      padding: 8px 0;
    }
    h2 {
      margin: 0 0 4px;
      font-size: 1rem;
      font-weight: 600;
    }
    .content {
      margin: 0 0 4px;
      color: var(--ion-color-medium);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .meta {
      display: flex;
      gap: 12px;
      margin: 0;
      font-size: 0.75rem;
    }
    .pending {
      color: var(--ion-color-warning-shade);
    }
  `,
})
export class NoteCardComponent {
  readonly note = input.required<Note>();
}
