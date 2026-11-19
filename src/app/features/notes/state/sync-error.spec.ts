import { describeSyncError } from './sync-error';

describe('describeSyncError', () => {
  it('explica los errores comunes de Supabase y qué hacer', () => {
    expect(describeSyncError('Bucket not found')).toContain('note-photos');
    expect(describeSyncError('new row violates row-level security policy')).toContain('permisos');
    expect(describeSyncError('TypeError: Failed to fetch')).toContain('conectar con el servidor');
    expect(describeSyncError('JWT expired')).toContain('sesión expiró');
  });

  it('muestra el mensaje original si no lo reconoce', () => {
    expect(describeSyncError('algo raro')).toBe('No se pudo sincronizar: algo raro');
  });
});
