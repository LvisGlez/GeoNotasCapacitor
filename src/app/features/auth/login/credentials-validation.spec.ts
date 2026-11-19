import { validateEmail, validatePassword } from './credentials-validation';

describe('validateEmail', () => {
  it('acepta correos comunes, con espacios alrededor', () => {
    expect(validateEmail(' tu@correo.com ')).toBeNull();
    expect(validateEmail('ana.lopez+notas@alumnos.uaa.mx')).toBeNull();
  });

  it('pide el correo cuando está vacío', () => {
    expect(validateEmail('  ')).toBe('Escribe tu correo.');
  });

  it('rechaza textos que no son correos, como ">>>"', () => {
    for (const email of [
      ' >>>',
      'tu@correo',
      '@correo.com',
      'tu correo@correo.com',
      'tu@<b>.com',
    ]) {
      expect(validateEmail(email)).toBe('Escribe un correo válido, como tu@correo.com.');
    }
  });
});

describe('validatePassword', () => {
  it('al entrar solo pide que no esté vacía', () => {
    expect(validatePassword('', 'signIn')).toBe('Escribe tu contraseña.');
    expect(validatePassword('123', 'signIn')).toBeNull();
  });

  it('al crear la cuenta pide entre 6 y 72 caracteres', () => {
    expect(validatePassword('>>>', 'signUp')).toBe('La contraseña necesita al menos 6 caracteres.');
    expect(validatePassword('a'.repeat(73), 'signUp')).toBe(
      'La contraseña puede tener hasta 72 caracteres.',
    );
    expect(validatePassword('secreta1', 'signUp')).toBeNull();
  });
});
