/** Explica en español por qué falló la sincronización y qué hacer. */
export function describeSyncError(message: string): string {
  if (/bucket not found/i.test(message)) {
    return 'Falta el bucket "note-photos" en Supabase. Ejecuta supabase/schema.sql en el SQL Editor.';
  }
  if (/could not find the table|does not exist|PGRST205/i.test(message)) {
    return 'No existe la tabla "notes" en Supabase. Ejecuta supabase/schema.sql en el SQL Editor.';
  }
  if (/row-level security|permission denied|unauthorized/i.test(message)) {
    return 'Supabase rechazó el cambio por permisos. Revisa que ejecutaste supabase/schema.sql completo.';
  }
  if (/jwt|token|sesión|session/i.test(message)) {
    return 'Tu sesión expiró. Cierra sesión y vuelve a entrar.';
  }
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(message)) {
    return 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';
  }
  if (/payload too large|maximum allowed size/i.test(message)) {
    return 'La foto es demasiado grande para subirla.';
  }
  return message.startsWith('No se pudo') ? message : `No se pudo sincronizar: ${message}`;
}
