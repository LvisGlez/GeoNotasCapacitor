import { DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { IonButton, IonDatetime, IonText } from '@ionic/angular';
import type { Note } from '../../../domain/models/note';

@Component({
  selector: 'app-note-reminder-field',
  imports: [DatePipe, IonButton, IonDatetime, IonText],
  template: `
    <section class="reminder-field">
      <h2>Recordatorio</h2>

      @if (reminderAt(); as at) {
        <p class="reminder" [class.expired]="isExpired()">
          {{ at | date: 'dd/MM/yyyy HH:mm' }}
          @if (isExpired()) {
            <span>(vencido)</span>
          }
        </p>
      }

      @if (errorMessage(); as error) {
        <ion-text color="danger">
          <p class="error-message">{{ error }}</p>
        </ion-text>
      }

      @if (editing()) {
        <ion-datetime
          presentation="date-time"
          locale="es-MX"
          hourCycle="h23"
          [min]="minDate()"
          [value]="initialValue()"
          [showDefaultButtons]="true"
          doneText="Aceptar"
          cancelText="Cancelar"
          (ionChange)="setReminder($event.detail.value)"
          (ionCancel)="editing.set(false)"
        />
      } @else {
        <div class="actions">
          @if (reminderAt()) {
            <ion-button fill="outline" (click)="startEditing()">Cambiar</ion-button>
            <ion-button fill="clear" color="danger" (click)="clearReminder()">Quitar</ion-button>
          } @else {
            <ion-button fill="outline" (click)="startEditing()">Programar recordatorio</ion-button>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .reminder-field {
      padding-top: 16px;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 1rem;
      font-weight: 600;
    }
    .reminder {
      margin: 0;
      font-variant-numeric: tabular-nums;
    }
    .reminder.expired {
      color: var(--ion-color-medium);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
    }
  `,
})
export class NoteReminderFieldComponent {
  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();

  readonly editing = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly minDate = signal(toLocalIso(Date.now()));

  protected readonly reminderAt = computed(() => this.note().reminderAt);
  protected readonly isExpired = computed(() => {
    const at = this.reminderAt();
    return at !== null && at <= Date.now();
  });
  protected readonly initialValue = computed(() => {
    const at = this.reminderAt();
    return toLocalIso(at !== null && at > Date.now() ? at : Date.now() + 60 * 60 * 1000);
  });

  /** Muestra el selector de fecha y hora, sin permitir fechas pasadas. */
  startEditing(): void {
    this.errorMessage.set(null);
    this.minDate.set(toLocalIso(Date.now()));
    this.editing.set(true);
  }

  /** Valida la fecha elegida y la emite como reminderAt en milisegundos. */
  setReminder(value: string | string[] | null | undefined): void {
    if (typeof value !== 'string' || !value) return;
    const at = new Date(value).getTime();
    if (Number.isNaN(at)) {
      this.errorMessage.set('La fecha no es válida.');
      return;
    }
    if (at <= Date.now()) {
      this.errorMessage.set('Elige una fecha y hora futuras.');
      return;
    }
    this.errorMessage.set(null);
    this.editing.set(false);
    this.changed.emit({ reminderAt: at });
  }

  /** Quita el recordatorio de la nota en edición. */
  clearReminder(): void {
    this.errorMessage.set(null);
    this.editing.set(false);
    this.changed.emit({ reminderAt: null });
  }
}

/** Convierte milisegundos en una fecha ISO local sin zona horaria, como la espera ion-datetime. */
function toLocalIso(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
