import { describe, expect, it } from 'vitest';
import { toLocationErrorMessage } from './location.service';

describe('toLocationErrorMessage', () => {
  it('reconoce el permiso negado en el teléfono y en el navegador', () => {
    const expected = 'Permite el acceso a la ubicación en Ajustes.';
    expect(toLocationErrorMessage(new Error('Location permission request was denied.'))).toBe(
      expected,
    );
    expect(toLocationErrorMessage({ code: 1, message: 'User denied Geolocation' })).toBe(expected);
  });

  it('pide activar la ubicación si el GPS está apagado', () => {
    const expected = 'Activa la ubicación del teléfono e intenta de nuevo.';
    expect(toLocationErrorMessage(new Error('Location services are not enabled.'))).toBe(expected);
    expect(toLocationErrorMessage(new Error('Request to enable location was denied.'))).toBe(
      expected,
    );
  });

  it('avisa si no se obtuvo la ubicación a tiempo', () => {
    const expected = 'No se pudo obtener la ubicación a tiempo. Intenta en un lugar abierto.';
    expect(
      toLocationErrorMessage(
        new Error('Could not obtain location in time. Try with a higher timeout.'),
      ),
    ).toBe(expected);
    expect(toLocationErrorMessage({ code: 3, message: 'Timeout expired' })).toBe(expected);
  });

  it('da un mensaje genérico para cualquier otro error', () => {
    const expected = 'No se pudo obtener la ubicación. Intenta de nuevo.';
    expect(toLocationErrorMessage(new Error('Algo salió mal'))).toBe(expected);
    expect(toLocationErrorMessage(null)).toBe(expected);
  });
});
