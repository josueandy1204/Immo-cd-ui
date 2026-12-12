import { HttpParams } from '@angular/common/http';

/** Construit des paramètres de requête en ignorant les valeurs vides (null, undefined, chaîne vide). */
export function toParams(...sources: object[]): HttpParams {
  let params = new HttpParams();
  for (const source of sources) {
    for (const [key, value] of Object.entries(source ?? {})) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
  }
  return params;
}
