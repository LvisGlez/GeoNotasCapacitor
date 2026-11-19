import type { PhotoRepository } from '../repositories/photo.repository';

export class GetPhotoUrlUseCase {
  /** Recibe el repositorio de fotos. */
  constructor(private readonly repository: PhotoRepository) {}

  /** Devuelve una URL para mostrar la foto que una nota tiene en el servidor. */
  execute(path: string): Promise<string> {
    return this.repository.getSignedUrl(path);
  }
}
