import type { PhotoRepository } from '../repositories/photo.repository';

export class GetPhotoUrlUseCase {
  /** Recibe el repositorio de fotos. */
  constructor(private readonly repository: PhotoRepository) {}

  /** Obtiene una URL temporal para mostrar la foto que la nota tiene en el servidor. */
  execute(path: string): Promise<string> {
    if (!path.trim()) return Promise.reject(new Error('La foto no tiene ruta en el servidor.'));
    return this.repository.getSignedUrl(path);
  }
}
