import { Preferences } from '@capacitor/preferences';
import type { SupportedStorage } from '@supabase/supabase-js';

export const preferencesStorage: SupportedStorage = {
  /** Lee un valor de la sesión guardada en Preferences. */
  async getItem(key: string): Promise<string | null> {
    return (await Preferences.get({ key })).value;
  },
  /** Guarda un valor de la sesión en Preferences. */
  async setItem(key: string, value: string): Promise<void> {
    await Preferences.set({ key, value });
  },
  /** Elimina un valor de la sesión de Preferences. */
  async removeItem(key: string): Promise<void> {
    await Preferences.remove({ key });
  },
};
