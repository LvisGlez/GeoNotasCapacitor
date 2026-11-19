import { Pipe, type PipeTransform } from '@angular/core';

const LOCALE = 'es-MX';
const DAY_MS = 24 * 60 * 60 * 1000;
const time = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' });
const dayMonth = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });
const dayMonthYear = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

@Pipe({ name: 'noteDate' })
export class NoteDatePipe implements PipeTransform {
  /**
   * Formatea una fecha corta en español. En la lista: la hora si es de hoy, "Ayer" o el día.
   * Completa: "Hoy", "Mañana" o el día, siempre con la hora (recordatorios y detalle).
   */
  transform(timestamp: number, mode: 'short' | 'full' = 'short', now = Date.now()): string {
    const date = new Date(timestamp);
    const days = calendarDaysBetween(new Date(now), date);
    if (mode === 'full') {
      const names: Record<number, string> = { [-1]: 'Ayer', 0: 'Hoy', 1: 'Mañana' };
      return `${names[days] ?? formatDay(date, now)}, ${time.format(date)}`;
    }
    if (days === 0) return time.format(date);
    if (days === -1) return 'Ayer';
    return formatDay(date, now);
  }
}

/** Cuenta los días de calendario entre dos fechas, sin importar la hora. */
function calendarDaysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
  return Math.round((end - start) / DAY_MS);
}

/** Muestra día y mes, y el año solo si no es el actual. */
function formatDay(date: Date, now: number): string {
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return (sameYear ? dayMonth : dayMonthYear).format(date);
}
