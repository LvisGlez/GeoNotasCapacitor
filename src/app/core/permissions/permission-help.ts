/** Dónde corre la app, para mostrar los pasos de desbloqueo de ese navegador o sistema. */
export type HelpPlatform =
  'native' | 'ios' | 'android' | 'safari-mac' | 'chrome' | 'firefox' | 'other';

/** Detecta la plataforma a partir del user agent. */
export function detectPlatform(
  native: boolean,
  userAgent = navigator.userAgent,
  touchPoints = navigator.maxTouchPoints,
): HelpPlatform {
  if (native) return 'native';
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && touchPoints > 1)) {
    return 'ios';
  }
  if (/android/i.test(userAgent)) return 'android';
  if (/firefox|fxios/i.test(userAgent)) return 'firefox';
  if (/edg|chrome|chromium|crios/i.test(userAgent)) return 'chrome';
  if (/safari/i.test(userAgent)) return 'safari-mac';
  return 'other';
}

/** Pasos para desbloquear las notificaciones en la plataforma indicada. */
export function notificationSteps(platform: HelpPlatform, host: string): string[] {
  switch (platform) {
    case 'safari-mac':
      return [
        'En la barra de menús, abre Safari y elige Ajustes.',
        'Entra a Sitios web y, en la lista de la izquierda, a Notificaciones.',
        `Busca "${host}" y cámbialo a Permitir.`,
        'Si no aparece en la lista, activa abajo "Permitir que los sitios web soliciten permiso para enviar notificaciones" y vuelve a tocar Activar notificaciones.',
        'Revisa también en Configuración del Sistema, Notificaciones, Safari, que estén permitidas.',
      ];
    case 'ios':
      return [
        'Abre la app Ajustes y entra a Notificaciones.',
        'Busca GeoNotas y activa Permitir notificaciones.',
      ];
    case 'android':
      return [
        `Toca el ícono que está junto a la dirección (${host}) o, si instalaste GeoNotas, mantén presionado su ícono y elige Información de la app.`,
        'Entra a Permisos o Notificaciones y elige Permitir.',
      ];
    case 'chrome':
      return [
        `Haz clic en el ícono que está a la izquierda de la dirección (${host}).`,
        'En Notificaciones, elige Permitir.',
      ];
    case 'firefox':
      return [
        'Haz clic en el candado que está junto a la dirección.',
        'Quita el bloqueo de "Enviar notificaciones".',
      ];
    case 'native':
      return [
        'Abre Ajustes del teléfono, Apps y luego GeoNotas.',
        'Entra a Notificaciones y actívalas.',
      ];
    default:
      return [
        `Abre la configuración del sitio "${host}" en tu navegador y permite las notificaciones.`,
      ];
  }
}

/** Pasos para desbloquear la ubicación en la plataforma indicada. */
export function locationSteps(platform: HelpPlatform, host: string): string[] {
  switch (platform) {
    case 'safari-mac':
      return [
        'En la barra de menús, abre Safari y elige Ajustes.',
        'Entra a Sitios web y, en la lista de la izquierda, a Ubicación.',
        `Busca "${host}" y cámbialo a Permitir.`,
        'En Configuración del Sistema, Privacidad y seguridad, Localización, activa Safari.',
      ];
    case 'ios':
      return [
        'Abre la app Ajustes y entra a Privacidad y seguridad, Localización: debe estar activada.',
        'En esa misma lista, elige Safari (o GeoNotas, si la instalaste) y permite la ubicación al usar la app.',
      ];
    case 'android':
      return [
        `Toca el ícono que está junto a la dirección (${host}) y entra a Permisos.`,
        'En Ubicación, elige Permitir. Revisa también que la ubicación del teléfono esté activada.',
      ];
    case 'chrome':
      return [
        `Haz clic en el ícono que está a la izquierda de la dirección (${host}).`,
        'En Ubicación, elige Permitir.',
        'En Mac, revisa también Configuración del Sistema, Privacidad y seguridad, Localización.',
      ];
    case 'firefox':
      return [
        'Haz clic en el candado que está junto a la dirección.',
        'Quita el bloqueo de "Acceder a tu ubicación".',
      ];
    case 'native':
      return [
        'Abre Ajustes del teléfono, Apps, GeoNotas, Permisos.',
        'En Ubicación, elige Permitir.',
      ];
    default:
      return [`Abre la configuración del sitio "${host}" en tu navegador y permite la ubicación.`];
  }
}
