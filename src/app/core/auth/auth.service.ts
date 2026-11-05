import { Injectable, computed, inject, signal } from '@angular/core';
import type { Session } from '@supabase/supabase-js';
import { SupabaseClientService } from '../supabase/supabase-client.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseClientService).client;
  private readonly currentSession = signal<Session | null>(null);
  private readonly restored: Promise<void>;

  readonly session = this.currentSession.asReadonly();
  readonly user = computed(() => this.currentSession()?.user ?? null);
  readonly isAuthenticated = computed(() => this.currentSession() !== null);

  /** Restaura la sesión guardada y escucha los cambios de sesión. */
  constructor() {
    this.restored = this.supabase.auth
      .getSession()
      .then(({ data }) => this.currentSession.set(data.session));
    this.supabase.auth.onAuthStateChange((_event, session) => this.currentSession.set(session));
  }

  /** Resuelve cuando la sesión guardada ya fue restaurada. */
  whenReady(): Promise<void> {
    return this.restored;
  }

  /** Inicia sesión con correo y contraseña. */
  async signIn(email: string, password: string): Promise<void> {
    const { error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  /** Registra una cuenta y devuelve si la sesión quedó iniciada. */
  async signUp(email: string, password: string): Promise<boolean> {
    const { data, error } = await this.supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data.session !== null;
  }

  /** Cierra la sesión actual. */
  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }

  /** Devuelve el id del usuario autenticado o falla si no hay sesión. */
  requireUserId(): string {
    const id = this.user()?.id;
    if (!id) throw new Error('No hay una sesión activa.');
    return id;
  }
}
