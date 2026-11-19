import { Injectable, inject } from '@angular/core';
import { PhotoRepository } from '../../domain/repositories/photo.repository';
import { PhotoStorageDataSource } from '../remote/photo.storage-datasource';

/** Repository: las fotos viven en el bucket privado de Supabase Storage. */
@Injectable()
export class PhotoRepositoryImpl extends PhotoRepository {
  private readonly storage = inject(PhotoStorageDataSource);

  /** Genera una URL firmada para la foto del bucket. */
  getSignedUrl(path: string): Promise<string> {
    return this.storage.getSignedUrl(path);
  }
}
