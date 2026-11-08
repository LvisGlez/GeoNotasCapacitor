import { Injectable, computed, inject, signal } from '@angular/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import type { Session } from '@supabase/supabase-js';
import { SupabaseClientService } from '../supabase/supabase-client.service';

const NATIVE_REDIRECT_URL = 'mx.lvisgonzalez.geonotas://login-callback';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseClientService).client;
  private readonly currentSession = signal<Session | null>(null);
  private readonly callbackError = signal<string | null>(null);
  private readonly restored: Promise<void>;

  readonly session = this.currentSession.asReadonly();
  readonly user = computed(() => this.currentSession()?.user ?? null);
  readonly isAuthenticated = computed(() => this.currentSession() !== null);
  readonly googleError = this.callbackError.asReadonly();

  /** Restaura la sesión guardada y escucha los cambios de sesión y el regreso de Google. */
  constructor() {
    this.restored = this.supabase.auth
      .getSession()
      .then(({ data }) => this.currentSession.set(data.session));
    this.supabase.auth.onAuthStateChange((_event, session) => this.currentSession.set(session));
    if (Capacitor.isNativePlatform()) {
      void App.addListener('appUrlOpen', ({ url }) => void this.completeGoogleSignIn(url));
    }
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

  /** Abre el inicio de sesión de Google en el navegador. */
  async signInWithGoogle(): Promise<void> {
    this.callbackError.set(null);
    const native = Capacitor.isNativePlatform();
    const { data, error } = await this.supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: native ? NATIVE_REDIRECT_URL : window.location.origin,
        skipBrowserRedirect: native,
      },
    });
    if (error) throw error;
    if (native) await Browser.open({ url: data.url });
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

  /** Cambia por una sesión el código que llega a la app por el deep link. */
  private async completeGoogleSignIn(url: string): Promise<void> {
    if (!url.startsWith(NATIVE_REDIRECT_URL)) return;
    await Browser.close();
    const params = new URL(url).searchParams;
    const code = params.get('code');
    if (!code) {
      this.callbackError.set(
        params.get('error_description') ?? 'No se pudo iniciar sesión con Google.',
      );
      return;
    }
    const { error } = await this.supabase.auth.exchangeCodeForSession(code);
    this.callbackError.set(error?.message ?? null);
  }
}
