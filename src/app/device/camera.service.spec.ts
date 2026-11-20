import { describe, expect, it } from 'vitest';
import { toCameraErrorMessage } from './camera.service';

describe('toCameraErrorMessage', () => {
  it('reconoce la cancelación por código y por el mensaje del navegador', () => {
    expect(toCameraErrorMessage({ code: 'OS-PLUG-CAMR-0006' })).toBe('No se tomó ninguna foto.');
    expect(toCameraErrorMessage(new Error('User cancelled photos app'))).toBe(
      'No se tomó ninguna foto.',
    );
  });

  it('reconoce el permiso negado', () => {
    expect(toCameraErrorMessage({ code: 'OS-PLUG-CAMR-0003' })).toBe(
      'Permite el acceso a la cámara en Ajustes.',
    );
    expect(toCameraErrorMessage(new Error('User denied access to camera'))).toBe(
      'Permite el acceso a la cámara en Ajustes.',
    );
  });

  it('avisa si el dispositivo no tiene cámara', () => {
    expect(toCameraErrorMessage({ code: 'OS-PLUG-CAMR-0007' })).toBe(
      'Este dispositivo no tiene cámara.',
    );
  });

  it('da un mensaje genérico para cualquier otro error', () => {
    expect(toCameraErrorMessage(new Error('Algo salió mal'))).toBe(
      'No se pudo tomar la foto. Intenta de nuevo.',
    );
    expect(toCameraErrorMessage(null)).toBe('No se pudo tomar la foto. Intenta de nuevo.');
  });
});
