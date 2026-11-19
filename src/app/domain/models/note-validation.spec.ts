import { firstNoteError, NOTE_TITLE_MAX_LENGTH, validateNote } from './note-validation';

describe('validateNote', () => {
  it('acepta un título con acentos, signos comunes y números, y el contenido vacío', () => {
    expect(validateNote({ title: '¿Visita a la parcela #2?', content: '' })).toEqual({
      title: null,
      content: null,
    });
  });

  it('pide el título cuando está vacío o solo tiene espacios', () => {
    expect(validateNote({ title: '   ', content: '' }).title).toBe('La nota necesita un título.');
  });

  it('rechaza los signos < y > en el título y en el contenido', () => {
    expect(validateNote({ title: ' >>>', content: 'Hola <b>mundo</b>' })).toEqual({
      title: 'El título no puede llevar los signos < ni >.',
      content: 'El contenido no puede llevar los signos < ni >.',
    });
  });

  it('rechaza textos hechos solo de signos', () => {
    expect(validateNote({ title: '!!!', content: '... ---' })).toEqual({
      title: 'El título necesita letras o números, no solo signos.',
      content: 'El contenido necesita letras o números, no solo signos.',
    });
  });

  it('rechaza un título más largo que el límite', () => {
    const title = 'a'.repeat(NOTE_TITLE_MAX_LENGTH + 1);
    expect(validateNote({ title, content: '' }).title).toBe(
      `El título puede tener hasta ${NOTE_TITLE_MAX_LENGTH} caracteres.`,
    );
  });

  it('devuelve primero el error del título', () => {
    expect(firstNoteError({ title: '', content: '>>>' })).toBe('La nota necesita un título.');
    expect(firstNoteError({ title: 'Junta', content: '>>>' })).toBe(
      'El contenido no puede llevar los signos < ni >.',
    );
    expect(firstNoteError({ title: 'Junta', content: 'Llevar la laptop' })).toBeNull();
  });
});
