/** Estado de un permiso del dispositivo: concedido, bloqueado, sin preguntar o no disponible. */
export type PermissionAccess = 'granted' | 'denied' | 'prompt' | 'unsupported';

/** Convierte el estado de permiso de un plugin de Capacitor al estado de la app. */
export function toPermissionAccess(state: string): PermissionAccess {
  return state === 'granted' || state === 'denied' ? state : 'prompt';
}
