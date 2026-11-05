import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  /** Lee la configuración del environment generado por scripts/set-env.mjs. */
  factory: () => ({ ...environment }),
});
