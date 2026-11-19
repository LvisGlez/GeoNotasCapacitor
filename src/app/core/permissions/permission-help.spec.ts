import { detectPlatform, locationSteps, notificationSteps } from './permission-help';

const SAFARI_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const CHROME_ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

describe('permission-help', () => {
  it('distingue Safari de Mac, Chrome, Android, iPhone, iPad y la app nativa', () => {
    expect(detectPlatform(false, SAFARI_MAC, 0)).toBe('safari-mac');
    expect(detectPlatform(false, CHROME_MAC, 0)).toBe('chrome');
    expect(detectPlatform(false, CHROME_ANDROID, 5)).toBe('android');
    expect(detectPlatform(false, SAFARI_IPHONE, 5)).toBe('ios');
    expect(detectPlatform(false, SAFARI_MAC, 5)).toBe('ios');
    expect(detectPlatform(true, CHROME_ANDROID, 5)).toBe('native');
  });

  it('indica en Safari de Mac qué sitio buscar en Ajustes', () => {
    const steps = notificationSteps('safari-mac', 'localhost:4200');

    expect(steps[0]).toContain('Safari');
    expect(steps).toContain('Busca "localhost:4200" y cámbialo a Permitir.');
    expect(locationSteps('safari-mac', 'localhost:4200')).toContain(
      'Busca "localhost:4200" y cámbialo a Permitir.',
    );
  });
});
