import { NoteDatePipe } from './note-date.pipe';

describe('NoteDatePipe', () => {
  const pipe = new NoteDatePipe();
  const now = new Date(2026, 10, 18, 16, 0).getTime();

  it('muestra la hora para las notas de hoy y "Ayer" para las de ayer', () => {
    expect(pipe.transform(new Date(2026, 10, 18, 14, 5).getTime(), 'short', now)).toMatch(
      /^2:05\sp\.\s?m\.$/,
    );
    expect(pipe.transform(new Date(2026, 10, 17, 23, 59).getTime(), 'short', now)).toBe('Ayer');
  });

  it('muestra el día, y el año solo si no es el actual', () => {
    expect(pipe.transform(new Date(2026, 10, 3).getTime(), 'short', now)).toBe('3 nov');
    expect(pipe.transform(new Date(2025, 10, 3).getTime(), 'short', now)).toBe('3 nov 2025');
  });

  it('nombra el día de un recordatorio cercano y siempre agrega la hora', () => {
    expect(pipe.transform(new Date(2026, 10, 19, 9, 0).getTime(), 'full', now)).toMatch(
      /^Mañana, 9:00\sa\.\s?m\.$/,
    );
    expect(pipe.transform(new Date(2026, 10, 25, 9, 0).getTime(), 'full', now)).toMatch(
      /^25 nov, 9:00\sa\.\s?m\.$/,
    );
  });
});
