import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alarmOutline, cloudUploadOutline, locationOutline } from 'ionicons/icons';
import type { Note } from '../../../domain/models/note';
import { CoordinatesPipe } from '../../pipes/coordinates.pipe';
import { NotePhotoComponent } from '../note-photo/note-photo.component';

@Component({
  selector: 'app-note-card',
  imports: [CoordinatesPipe, DatePipe, IonIcon, NotePhotoComponent],
  template: `
    <article class="note-card">
      <div class="body">
        <div class="header">
          <h2>{{ note().title || 'Sin título' }}</h2>
          <time class="updated">{{ note().updatedAt | date: 'dd/MM/yy HH:mm' }}</time>
        </div>
        @if (note().content) {
          <p class="content">{{ note().content }}</p>
        }
        <p class="meta">
          @if (note().latitude !== null) {
            <span class="location">
              <ion-icon name="location-outline" aria-hidden="true" />
              {{ note() | coordinates }}
            </span>
          }
          @if (note().reminderAt; as at) {
            <span class="reminder" [class.expired]="reminderExpired()">
              <ion-icon name="alarm-outline" aria-hidden="true" />
              {{ at | date: 'dd/MM HH:mm' }}{{ reminderExpired() ? ' (vencido)' : '' }}
            </span>
          }
          @if (note().syncStatus === 'pending') {
            <span class="pending">
              <ion-icon name="cloud-upload-outline" aria-hidden="true" />
              Pendiente de sincronizar
            </span>
          }
        </p>
      </div>
      @if (hasPhoto()) {
        <app-note-photo class="thumb" [note]="note()" variant="thumb" />
      }
    </article>
  `,
  styles: `
    .note-card {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      width: 100%;
      padding: 10px 0;
    }
    .body {
      flex: 1;
      min-width: 0;
    }
    .header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    h2 {
      margin: 0 0 4px;
      overflow: hidden;
      font-size: 1rem;
      font-weight: 600;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .updated {
      flex: none;
      font-size: 0.7rem;
      color: var(--ion-color-medium);
    }
    .content {
      margin: 0 0 6px;
      color: var(--ion-color-medium);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
      margin: 0;
      font-size: 0.75rem;
    }
    .meta span {
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }
    .reminder {
      color: var(--ion-color-primary);
    }
    .reminder.expired {
      color: var(--ion-color-medium);
    }
    .pending {
      color: var(--ion-color-warning-shade);
    }
  `,
})
export class NoteCardComponent {
  readonly note = input.required<Note>();

  protected readonly hasPhoto = computed(
    () => this.note().localPhotoPath !== null || this.note().photoPath !== null,
  );
  protected readonly reminderExpired = computed(() => {
    const at = this.note().reminderAt;
    return at !== null && at <= Date.now();
  });

  /** Registra los iconos de los indicadores. */
  constructor() {
    addIcons({ alarmOutline, cloudUploadOutline, locationOutline });
  }
}
