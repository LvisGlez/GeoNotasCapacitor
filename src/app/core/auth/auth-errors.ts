const GENERIC_MESSAGE = 'No se pudo completar la operación. Intenta de nuevo.';
const NETWORK_MESSAGE = 'Sin conexión. Revisa tu internet e intenta de nuevo.';
const RATE_LIMIT_MESSAGE = 'Demasiados intentos. Espera un momento y vuelve a intentarlo.';
const MIN_PASSWORD_LENGTH = 6;

interface ErrorRule {
  codes: string[];
  pattern: RegExp;
  message: string;
}

/** Errores comunes de Supabase Auth, reconocidos por su código o por su texto en inglés. */
const RULES: ErrorRule[] = [
  {
    codes: ['invalid_credentials'],
    pattern: /invalid login credentials/i,
    message: 'Correo o contraseña incorrectos.',
  },
  {
    codes: ['email_not_confirmed'],
    pattern: /email not confirmed/i,
    message: 'Confirma tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.',
  },
  {
    codes: ['user_already_exists', 'email_exists'],
    pattern: /already (registered|exists)/i,
    message: 'Ya existe una cuenta con ese correo. Inicia sesión.',
  },
  {
    codes: ['weak_password'],
    pattern: /password should be|weak password/i,
    message: `La contraseña es muy débil. Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
  },
  {
    codes: ['over_request_rate_limit', 'over_email_send_rate_limit', 'too_many_requests'],
    pattern: /rate limit|too many|for security purposes/i,
    message: RATE_LIMIT_MESSAGE,
  },
  {
    codes: ['email_address_invalid', 'validation_failed'],
    pattern: /invalid format|email address .* is invalid|unable to validate email/i,
    message: 'El correo no es válido.',
  },
  {
    codes: [],
    pattern: /failed to fetch|network|fetch failed|load failed|timeout/i,
    message: NETWORK_MESSAGE,
  },
];

/** Traduce un error de Supabase Auth a un mensaje en español; si no lo reconoce, usa el mensaje de respaldo. */
export function toSpanishMessage(error: unknown, fallback = GENERIC_MESSAGE): string {
  const { code, status, message, name } = describe(error);
  if (name === 'AuthRetryableFetchError' || status === 0) {
    return NETWORK_MESSAGE;
  }
  const rule =
    RULES.find((r) => code !== undefined && r.codes.includes(code)) ??
    RULES.find((r) => r.pattern.test(message));
  if (rule) return rule.message;
  if (status === 429) return RATE_LIMIT_MESSAGE;
  return fallback;
}

/** Indica si el texto tiene forma de correo electrónico. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Indica si la contraseña cumple el largo mínimo que pide Supabase. */
export function isValidPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

/** Extrae código, estado, texto y nombre de cualquier valor lanzado. */
function describe(error: unknown): {
  code?: string;
  status?: number;
  message: string;
  name?: string;
} {
  if (typeof error === 'string') return { message: error };
  if (error && typeof error === 'object') {
    const { code, status, message, name } = error as Record<string, unknown>;
    return {
      code: typeof code === 'string' ? code : undefined,
      status: typeof status === 'number' ? status : undefined,
      message: typeof message === 'string' ? message : '',
      name: typeof name === 'string' ? name : undefined,
    };
  }
  return { message: '' };
}
