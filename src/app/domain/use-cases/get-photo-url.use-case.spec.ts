import { describe, expect, it } from 'vitest';
import { PhotoRepository } from '../repositories/photo.repository';
import { GetPhotoUrlUseCase } from './get-photo-url.use-case';

class FakePhotoRepository extends PhotoRepository {
  readonly requested: string[] = [];

  /** Registra la ruta pedida y devuelve una URL firmada de prueba. */
  getSignedUrl(path: string): Promise<string> {
    this.requested.push(path);
    return Promise.resolve(`https://storage.test/${path}?token=abc`);
  }
}

describe('GetPhotoUrlUseCase', () => {
  it('devuelve la URL firmada de la foto del servidor', async () => {
    const repository = new FakePhotoRepository();
    const useCase = new GetPhotoUrlUseCase(repository);

    const url = await useCase.execute('user-1/n1.jpg');

    expect(url).toBe('https://storage.test/user-1/n1.jpg?token=abc');
    expect(repository.requested).toEqual(['user-1/n1.jpg']);
  });

  it('rechaza una ruta vacía sin llamar al repositorio', async () => {
    const repository = new FakePhotoRepository();
    const useCase = new GetPhotoUrlUseCase(repository);

    await expect(useCase.execute('  ')).rejects.toThrow('La foto no tiene ruta en el servidor.');
    expect(repository.requested).toHaveLength(0);
  });
});
