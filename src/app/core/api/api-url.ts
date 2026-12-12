import { environment } from '../../../environments/environment';

/** Préfixe des routes de l'API. Passera à « /api/v1 » avec le versionnage (lot 3). */
export const API = `${environment.apiUrl}/api`;

/** Transforme une URL de fichier renvoyée par l'API (« /files/… ») en URL absolue. */
export function fileUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }
  return /^https?:\/\//.test(path) ? path : `${environment.apiUrl}${path}`;
}
