import type { Note } from './note';

export const NOTE_TITLE_MAX_LENGTH = 100;
export const NOTE_CONTENT_MAX_LENGTH = 5000;

/** Mensaje de error de cada campo de texto de la nota; null si el campo es válido. */
export interface NoteErrors {
  title: string | null;
  content: string | null;
}

const LETTER_OR_NUMBER = /[\p{L}\p{N}]/u;
const MARKUP = /[<>]/;

/** Revisa el título (obligatorio) y el contenido (opcional) de la nota. */
export function validateNote(note: Pick<Note, 'title' | 'content'>): NoteErrors {
  const title = note.title.trim();
  const content = note.content.trim();
  return {
    title: title
      ? validateText(title, 'El título', NOTE_TITLE_MAX_LENGTH)
      : 'La nota necesita un título.',
    content: content ? validateText(content, 'El contenido', NOTE_CONTENT_MAX_LENGTH) : null,
  };
}

/** Devuelve el primer error de la nota o null si se puede guardar. */
export function firstNoteError(note: Pick<Note, 'title' | 'content'>): string | null {
  const errors = validateNote(note);
  return errors.title ?? errors.content;
}

/** Rechaza textos demasiado largos, con < o > (parecen código) o hechos solo de signos, como ">>>". */
function validateText(text: string, field: string, maxLength: number): string | null {
  if (text.length > maxLength) return `${field} puede tener hasta ${maxLength} caracteres.`;
  if (MARKUP.test(text)) return `${field} no puede llevar los signos < ni >.`;
  if (!LETTER_OR_NUMBER.test(text)) return `${field} necesita letras o números, no solo signos.`;
  return null;
}
