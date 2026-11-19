import { Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonDatetime, IonIcon, IonModal } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alarmOutline, notificationsOutline } from 'ionicons/icons';
import { PermissionsService } from '../../../core/permissions/permissions.service';
import type { Note } from '../../../domain/models/note';
import { NoteDatePipe } from '../../pipes/note-date.pipe';

@Component({
  selector: 'app-note-reminder-field',
  imports: [IonButton, IonIcon, IonModal, IonDatetime, RouterLink, NoteDatePipe],
  template: `
    <section class="note-field" aria-label="Recordatorio">
      <div class="note-field-header">
        <ion-icon name="alarm-outline" aria-hidden="true" />
        Recordatorio
      </div>
      <p class="note-field-value">
        @if (note().reminderAt; as reminderAt) {
          {{ reminderAt | noteDate: 'full' }}
        } @else {
          Sin recordatorio
        }
      </p>
      @if (message(); as text) {
        <p class="note-field-message" role="status">{{ text }}</p>
      }
      <div class="notifications-status" role="status">
        @switch (permissions.notifications()) {
          @case ('prompt') {
            <p class="note-field-message">
              Falta activar las notificaciones para que GeoNotas te avise a la hora del
              recordatorio.
            </p>
          }
          @case ('denied') {
            <p class="note-field-message">
              Las notificaciones están bloqueadas.
              <a routerLink="/settings">Ver cómo activarlas</a>
            </p>
          }
          @case ('unsupported') {
            <p class="note-field-message">
              Este navegador no permite notificaciones.
              <a routerLink="/settings">Más información</a>
            </p>
          }
        }
      </div>
      <div class="note-field-actions">
        <ion-button fill="outline" size="small" (click)="openPicker()">
          <ion-icon slot="start" name="alarm-outline" aria-hidden="true" />
          {{ note().reminderAt ? 'Cambiar' : 'Programar' }}
        </ion-button>
        @if (permissions.notifications() === 'prompt') {
          <ion-button size="small" (click)="permissions.enableNotifications()">
            <ion-icon slot="start" name="notifications-outline" aria-hidden="true" />
            Activar notificaciones
          </ion-button>
        }
        @if (note().reminderAt) {
          <ion-button fill="clear" size="small" color="danger" (click)="clearReminder()">
            Quitar
          </ion-button>
        }
      </div>
      <ion-modal class="reminder-modal" [isOpen]="picking()" (didDismiss)="picking.set(false)">
        <ng-template>
          <ion-datetime
            presentation="date-time"
            locale="es-MX"
            doneText="Listo"
            cancelText="Cancelar"
            [showDefaultButtons]="true"
            [min]="min()"
            [value]="initialValue()"
            (ionChange)="setReminder($event.detail.value)"
          >
            <span slot="title">¿Cuándo te lo recuerdo?</span>
            <span slot="time-label">Hora</span>
          </ion-datetime>
        </ng-template>
      </ion-modal>
    </section>
  `,
  styles: `
    ion-modal.reminder-modal {
      --width: fit-content;
      --height: fit-content;
      --border-radius: 16px;
    }
    .notifications-status:empty {
      display: none;
    }
    a {
      color: var(--ion-color-primary);
      font-weight: 600;
    }
  `,
})
export class NoteReminderFieldComponent {
  protected readonly permissions = inject(PermissionsService);

  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();

  protected readonly picking = signal(false);
  protected readonly min = signal('');
  protected readonly initialValue = signal('');
  protected readonly message = signal<string | null>(null);

  /** Registra los iconos del campo. */
  constructor() {
    addIcons({ alarmOutline, notificationsOutline });
  }

  /** Abre el selector de fecha y hora, sin permitir fechas pasadas. */
  openPicker(): void {
    const now = new Date();
    const nextHour = new Date(now);
    nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    this.min.set(toLocalIso(now));
    this.initialValue.set(toLocalIso(new Date(this.note().reminderAt ?? nextHour.getTime())));
    this.picking.set(true);
  }

  /** Asigna el recordatorio elegido y pide el permiso de notificaciones en el mismo toque. */
  setReminder(value: string | string[] | null | undefined): void {
    if (typeof value !== 'string') return;
    const reminderAt = new Date(value).getTime();
    if (Number.isNaN(reminderAt) || reminderAt <= Date.now()) {
      this.message.set('Elige una fecha y hora en el futuro.');
      return;
    }
    this.message.set(null);
    this.changed.emit({ reminderAt });
    void this.permissions.enableNotifications();
  }

  /** Quita el recordatorio de la nota. */
  clearReminder(): void {
    this.message.set(null);
    this.changed.emit({ reminderAt: null });
  }
}

/** Convierte una fecha a texto ISO en hora local y sin zona, como lo espera ion-datetime. */
function toLocalIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
