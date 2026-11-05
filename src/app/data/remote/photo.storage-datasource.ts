import { Injectable, inject } from '@angular/core';
import { SupabaseClientService } from '../../core/supabase/supabase-client.service';

const BUCKET = 'note-photos';

@Injectable({ providedIn: 'root' })
export class PhotoStorageDataSource {
  private readonly storage = inject(SupabaseClientService).client.storage;

  /** Arma la ruta de la foto dentro de la carpeta del usuario. */
  buildPath(userId: string, noteId: string): string {
    return `${userId}/${noteId}.jpg`;
  }

  /** Sube o reemplaza la foto de una nota. */
  async upload(path: string, photo: Blob): Promise<void> {
    const { error } = await this.storage
      .from(BUCKET)
      .upload(path, photo, { upsert: true, contentType: 'image/jpeg' });
    if (error) throw error;
  }

  /** Genera una URL temporal para mostrar una foto del bucket privado. */
  async getSignedUrl(path: string, expiresInSeconds = 3600): Promise<string> {
    const { data, error } = await this.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
    if (error) throw error;
    return data.signedUrl;
  }

  /** Borra la foto de una nota. */
  async remove(path: string): Promise<void> {
    const { error } = await this.storage.from(BUCKET).remove([path]);
    if (error) throw error;
  }
}
