import { Injectable, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { SupabaseClientService } from '../../core/supabase/supabase-client.service';
import type { NoteDto } from './note.dto';

const TABLE = 'notes';

@Injectable({ providedIn: 'root' })
export class NoteRemoteDataSource {
  private readonly supabase = inject(SupabaseClientService).client;
  private readonly auth = inject(AuthService);

  /** Descarga todas las notas del usuario autenticado. */
  async fetchAll(): Promise<NoteDto[]> {
    const { data, error } = await this.supabase
      .from(TABLE)
      .select('*')
      .eq('user_id', this.auth.requireUserId());
    if (error) throw error;
    return data as NoteDto[];
  }

  /** Inserta una nota nueva del usuario autenticado. */
  async insert(dto: NoteDto): Promise<void> {
    const { error } = await this.supabase
      .from(TABLE)
      .insert({ ...dto, user_id: this.auth.requireUserId() });
    if (error) throw error;
  }

  /** Actualiza una nota del usuario autenticado y devuelve si existía. */
  async update(dto: NoteDto): Promise<boolean> {
    const userId = this.auth.requireUserId();
    const { data, error } = await this.supabase
      .from(TABLE)
      .update({ ...dto, user_id: userId })
      .eq('id', dto.id)
      .eq('user_id', userId)
      .select('id');
    if (error) throw error;
    return data.length > 0;
  }

  /** Indica si la nota existe en el servidor y la cuenta actual puede verla. */
  async exists(id: string): Promise<boolean> {
    const { data, error } = await this.supabase.from(TABLE).select('id').eq('id', id).maybeSingle();
    if (error) throw error;
    return data !== null;
  }

  /** Elimina definitivamente una nota del usuario autenticado. */
  async delete(id: string): Promise<void> {
    const { error } = await this.supabase
      .from(TABLE)
      .delete()
      .eq('id', id)
      .eq('user_id', this.auth.requireUserId());
    if (error) throw error;
  }
}
