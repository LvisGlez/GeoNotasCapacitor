import { Injectable, inject } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { APP_CONFIG } from '../config/app-config';
import { preferencesStorage } from './preferences-storage';

/** Singleton: una sola instancia del cliente de Supabase para toda la app. */
@Injectable({ providedIn: 'root' })
export class SupabaseClientService {
  private readonly config = inject(APP_CONFIG);

  readonly client: SupabaseClient = createClient(
    this.config.supabaseUrl,
    this.config.supabaseAnonKey,
    {
      auth: {
        storage: preferencesStorage,
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    },
  );
}
