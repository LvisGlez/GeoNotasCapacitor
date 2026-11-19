import { Component, computed, inject, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alarmOutline, cloudUploadOutline, imageOutline, locationOutline } from 'ionicons/icons';
import { ClockService } from '../../../core/time/clock.service';
import type { Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';
import { NoteDatePipe } from '../../pipes/note-date.pipe';

@Component({
  selector: 'app-note-card',
  imports: [IonIcon, CoordinatesPipe, NoteDatePipe],
  template: `
    <article class="note-card">
      <header>
        <h2>{{ note().title || 'Sin título' }}</h2>
        <span class="date">{{ note().updatedAt | noteDate }}</span>
      </header>
      @if (note().content) {
        <p class="content">{{ note().content }}</p>
      }
      @if (hasMeta()) {
        <p class="meta">
          @if (note().latitude !== null) {
            <span class="location">
              <ion-icon name="location-outline" aria-hidden="true" />
              <span class="sr-only">Ubicación:</span>
              {{ note() | coordinates }}
            </span>
          }
          @if (note().reminderAt; as reminderAt) {
            <span class="reminder" [class.overdue]="overdue()">
              <ion-icon name="alarm-outline" aria-hidden="true" />
              @if (overdue()) {
                Vencido: {{ reminderAt | noteDate: 'full' }}
              } @else {
                <span class="sr-only">Recordatorio:</span>
                {{ reminderAt | noteDate: 'full' }}
              }
            </span>
          }
          @if (note().localPhotoPath || note().photoPath) {
            <span class="photo">
              <ion-icon name="image-outline" aria-hidden="true" />
              Foto
            </span>
          }
          @if (note().syncStatus === 'pending') {
            <span class="pending">
              <ion-icon name="cloud-upload-outline" aria-hidden="true" />
              Pendiente de sincronizar
            </span>
          }
        </p>
      }
    </article>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
    .note-card {
      padding: 12px 0;
    }
    header {
      display: flex;
      align-items: baseline;
      gap: 12px;
    }
    h2 {
      flex: 1;
      min-width: 0;
      margin: 0;
      font-size: 1rem;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .date {
      flex-shrink: 0;
      font-size: 0.75rem;
      color: var(--ion-color-medium);
    }
    .content {
      margin: 4px 0 0;
      font-size: 0.875rem;
      line-height: 1.4;
      color: var(--ion-color-medium);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 10px 0 0;
      font-size: 0.75rem;
    }
    .meta > span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--app-chip-background, rgba(0, 0, 0, 0.07));
      color: var(--ion-color-medium);
    }
    .meta ion-icon {
      font-size: 14px;
    }
    .meta > .reminder.overdue {
      color: var(--ion-color-danger);
      background: rgba(var(--ion-color-danger-rgb), 0.14);
    }
    .meta > .pending {
      background: rgba(var(--ion-color-warning-rgb), 0.2);
      color: var(--ion-text-color, #000);
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
})
export class NoteCardComponent {
  private readonly clock = inject(ClockService);

  readonly note = input.required<Note>();

  /** Indica si el recordatorio ya pasó y nadie lo ha marcado como hecho. */
  protected readonly overdue = computed(() => {
    const reminderAt = this.note().reminderAt;
    return reminderAt !== null && reminderAt <= this.clock.now();
  });

  /** Registra los iconos de las etiquetas de la nota. */
  constructor() {
    addIcons({ alarmOutline, cloudUploadOutline, imageOutline, locationOutline });
  }

  /** Indica si la nota tiene algún dato que mostrar como etiqueta. */
  protected readonly hasMeta = computed(() => {
    const note = this.note();
    return (
      note.latitude !== null ||
      note.reminderAt !== null ||
      Boolean(note.localPhotoPath || note.photoPath) ||
      note.syncStatus === 'pending'
    );
  });
}
