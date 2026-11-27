import { describe, expect, it } from 'vitest';
import { isValidEmail, isValidPassword, toSpanishMessage } from './auth-errors';

/** Simula un AuthError de Supabase con su código y estado. */
function authError(message: string, status?: number, code?: string, name = 'AuthApiError') {
  return Object.assign(new Error(message), { status, code, name });
}

describe('toSpanishMessage', () => {
  it('traduce las credenciales inválidas', () => {
    const expected = 'Correo o contraseña incorrectos.';
    expect(
      toSpanishMessage(authError('Invalid login credentials', 400, 'invalid_credentials')),
    ).toBe(expected);
    expect(toSpanishMessage(new Error('Invalid login credentials'))).toBe(expected);
  });

  it('traduce el correo no confirmado', () => {
    expect(toSpanishMessage(authError('Email not confirmed', 400, 'email_not_confirmed'))).toBe(
      'Confirma tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.',
    );
  });

  it('traduce el usuario ya registrado', () => {
    const expected = 'Ya existe una cuenta con ese correo. Inicia sesión.';
    expect(toSpanishMessage(authError('User already registered', 422, 'user_already_exists'))).toBe(
      expected,
    );
    expect(toSpanishMessage(new Error('User already registered'))).toBe(expected);
  });

  it('traduce la contraseña débil', () => {
    expect(
      toSpanishMessage(
        authError('Password should be at least 6 characters.', 422, 'weak_password'),
      ),
    ).toBe('La contraseña es muy débil. Usa al menos 6 caracteres.');
  });

  it('traduce los demasiados intentos por código, texto o estado 429', () => {
    const expected = 'Demasiados intentos. Espera un momento y vuelve a intentarlo.';
    expect(
      toSpanishMessage(authError('Request rate limit reached', 429, 'over_request_rate_limit')),
    ).toBe(expected);
    expect(
      toSpanishMessage(
        new Error('For security purposes, you can only request this after 30 seconds.'),
      ),
    ).toBe(expected);
    expect(toSpanishMessage(authError('Slow down', 429))).toBe(expected);
  });

  it('traduce la falta de conexión', () => {
    const expected = 'Sin conexión. Revisa tu internet e intenta de nuevo.';
    expect(
      toSpanishMessage(authError('Failed to fetch', 0, undefined, 'AuthRetryableFetchError')),
    ).toBe(expected);
    expect(toSpanishMessage(new TypeError('Failed to fetch'))).toBe(expected);
    expect(toSpanishMessage(new TypeError('Load failed'))).toBe(expected);
  });

  it('traduce el correo con formato inválido', () => {
    expect(
      toSpanishMessage(
        authError('Unable to validate email address: invalid format', 400, 'validation_failed'),
      ),
    ).toBe('El correo no es válido.');
  });

  it('reconoce textos sueltos además de errores', () => {
    expect(toSpanishMessage('Invalid login credentials')).toBe('Correo o contraseña incorrectos.');
  });

  it('da un mensaje genérico para cualquier otro error', () => {
    const expected = 'No se pudo completar la operación. Intenta de nuevo.';
    expect(toSpanishMessage(new Error('Database error saving new user'))).toBe(expected);
    expect(toSpanishMessage(null)).toBe(expected);
    expect(toSpanishMessage(42)).toBe(expected);
  });

  it('usa el mensaje de respaldo si no reconoce el error', () => {
    expect(toSpanishMessage('access_denied', 'No se pudo iniciar sesión con Google.')).toBe(
      'No se pudo iniciar sesión con Google.',
    );
  });
});

describe('isValidEmail', () => {
  it('acepta correos con usuario, arroba y dominio', () => {
    expect(isValidEmail('ana@example.com')).toBe(true);
    expect(isValidEmail('  ana.perez@uni.edu.mx  ')).toBe(true);
  });

  it('rechaza correos incompletos', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('ana')).toBe(false);
    expect(isValidEmail('ana@')).toBe(false);
    expect(isValidEmail('ana@example')).toBe(false);
    expect(isValidEmail('ana perez@example.com')).toBe(false);
  });
});

describe('isValidPassword', () => {
  it('pide al menos 6 caracteres', () => {
    expect(isValidPassword('12345')).toBe(false);
    expect(isValidPassword('123456')).toBe(true);
  });
});
