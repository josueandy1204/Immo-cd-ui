import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

const ACCESS = 'immo.accessToken';
const REFRESH = 'immo.refreshToken';

/**
 * Persistance des jetons. Sur Android/iOS, Capacitor Preferences écrit dans le stockage natif de l'application ;
 * sur le web, dans localStorage. Pour un niveau supérieur, remplacer par un stockage chiffré
 * (Keychain / Keystore) sans changer cette interface.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorage {
  async load(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    const [access, refresh] = await Promise.all([Preferences.get({ key: ACCESS }), Preferences.get({ key: REFRESH })]);
    return { accessToken: access.value, refreshToken: refresh.value };
  }

  async save(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      Preferences.set({ key: ACCESS, value: accessToken }),
      Preferences.set({ key: REFRESH, value: refreshToken }),
    ]);
  }

  async clear(): Promise<void> {
    await Promise.all([Preferences.remove({ key: ACCESS }), Preferences.remove({ key: REFRESH })]);
  }
}
