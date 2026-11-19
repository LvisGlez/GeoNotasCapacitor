import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ActionSheetController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alarmOutline, checkmarkDoneOutline, timeOutline } from 'ionicons/icons';
import { ClockService } from '../../../core/time/clock.service';
import type { Note } from '../../../domain/models/note';
import { NoteDatePipe } from '../../../shared/pipes/note-date.pipe';
import { NotesStore } from '../state/notes.store';

type ReminderTab = 'upcoming' | 'overdue';

interface ReminderSection {
  label: string;
  notes: Note[];
}

const HOUR_MS = 3_600_000;

@Component({
  selector: 'app-reminders',
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonContent,
    IonButton,
    IonIcon,
    NoteDatePipe,
  ],
  templateUrl: './reminders.page.html',
  styleUrl: './reminders.page.scss',
})
export class RemindersPage {
  protected readonly store = inject(NotesStore);
  private readonly clock = inject(ClockService);
  private readonly actionSheets = inject(ActionSheetController);

  protected readonly tab = signal<ReminderTab>(
    this.store.reminderGroups().overdue.length > 0 ? 'overdue' : 'upcoming',
  );
  protected readonly sections = computed(() => {
    const { upcoming, overdue } = this.store.reminderGroups();
    return this.tab() === 'upcoming'
      ? groupByDay(upcoming, this.clock.now(), upcomingLabel)
      : groupByDay(overdue, this.clock.now(), overdueLabel);
  });

  /** Registra los iconos de la página. */
  constructor() {
    addIcons({ alarmOutline, checkmarkDoneOutline, timeOutline });
  }

  /** Cambia entre próximos y vencidos. */
  protected selectTab(value: unknown): void {
    if (value === 'upcoming' || value === 'overdue') this.tab.set(value);
  }

  /** Ofrece opciones para posponer el recordatorio. */
  async snooze(note: Note): Promise<void> {
    const now = Date.now();
    const tomorrowAt9 = new Date(now);
    tomorrowAt9.setDate(tomorrowAt9.getDate() + 1);
    tomorrowAt9.setHours(9, 0, 0, 0);
    const sheet = await this.actionSheets.create({
      header: 'Posponer recordatorio',
      subHeader: note.title,
      buttons: [
        { text: 'En 1 hora', handler: () => void this.store.snooze(note, now + HOUR_MS) },
        {
          text: 'Mañana a las 9:00',
          handler: () => void this.store.snooze(note, tomorrowAt9.getTime()),
        },
        { text: 'En una semana', handler: () => void this.store.snooze(note, now + 168 * HOUR_MS) },
        { text: 'Cancelar', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  /** Da por atendido el recordatorio. */
  complete(note: Note): Promise<void> {
    return this.store.completeReminder(note);
  }
}

/** Agrupa las notas en secciones por día, conservando su orden. */
function groupByDay(
  notes: Note[],
  now: number,
  labelFor: (days: number) => string,
): ReminderSection[] {
  const sections: ReminderSection[] = [];
  for (const note of notes) {
    const label = labelFor(calendarDaysBetween(now, note.reminderAt ?? now));
    const last = sections.at(-1);
    if (last?.label === label) last.notes.push(note);
    else sections.push({ label, notes: [note] });
  }
  return sections;
}

/** Nombre de la sección de un recordatorio próximo según cuántos días faltan. */
function upcomingLabel(days: number): string {
  if (days <= 0) return 'Hoy';
  if (days === 1) return 'Mañana';
  return days < 7 ? 'Esta semana' : 'Más adelante';
}

/** Nombre de la sección de un recordatorio vencido según cuántos días pasaron. */
function overdueLabel(days: number): string {
  if (days >= 0) return 'Hoy';
  if (days === -1) return 'Ayer';
  return days > -7 ? 'Esta semana' : 'Antes';
}

/** Cuenta los días de calendario entre dos momentos, sin importar la hora. */
function calendarDaysBetween(from: number, to: number): number {
  const start = new Date(from);
  const end = new Date(to);
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  return Math.round((endDay - startDay) / (24 * HOUR_MS));
}
