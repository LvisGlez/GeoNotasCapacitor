import { PhotoRepository } from '../repositories/photo.repository';
import { GetPhotoUrlUseCase } from './get-photo-url.use-case';

class FakePhotoRepository extends PhotoRepository {
  readonly requested: string[] = [];

  /** Devuelve una URL falsa y recuerda la ruta pedida. */
  getSignedUrl(path: string): Promise<string> {
    this.requested.push(path);
    return Promise.resolve(`https://fotos.test/${path}?token=1`);
  }
}

describe('GetPhotoUrlUseCase', () => {
  it('pide al repositorio la URL de la foto de la nota', async () => {
    const repository = new FakePhotoRepository();

    const url = await new GetPhotoUrlUseCase(repository).execute('u1/n1.jpg');

    expect(url).toBe('https://fotos.test/u1/n1.jpg?token=1');
    expect(repository.requested).toEqual(['u1/n1.jpg']);
  });
});
