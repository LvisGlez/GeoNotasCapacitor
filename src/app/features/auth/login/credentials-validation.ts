export type CredentialsAction = 'signIn' | 'signUp';

/** Supabase pide al menos 6 caracteres y solo toma en cuenta los primeros 72. */
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 72;

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}$/u;

/** Revisa que el correo tenga la forma nombre@dominio.com, sin espacios ni signos como < o >. */
export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Escribe tu correo.';
  if (email.length > 254 || !EMAIL.test(email)) {
    return 'Escribe un correo válido, como tu@correo.com.';
  }
  return null;
}

/** Al entrar solo pide la contraseña; al crear la cuenta revisa también su largo. */
export function validatePassword(value: string, action: CredentialsAction): string | null {
  if (!value) return 'Escribe tu contraseña.';
  if (action === 'signIn') return null;
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `La contraseña necesita al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `La contraseña puede tener hasta ${PASSWORD_MAX_LENGTH} caracteres.`;
  }
  return null;
}
