import { Injectable, inject } from '@angular/core';
import { PhotoRepository } from '../../domain/repositories/photo.repository';
import { PhotoStorageDataSource } from '../remote/photo.storage-datasource';

/** Repository: obtiene las fotos del bucket privado note-photos de Supabase Storage. */
@Injectable()
export class PhotoRepositoryImpl extends PhotoRepository {
  private readonly storage = inject(PhotoStorageDataSource);

  /** Pide a Supabase Storage una URL firmada de la foto. */
  getSignedUrl(path: string): Promise<string> {
    return this.storage.getSignedUrl(path);
  }
}
