import { HttpErrorResponse } from '@angular/common/http';
import type { AbstractControl, FormGroup } from '@angular/forms';

import type { ApiError } from '../api/models';

/** Extrait l'ApiError du backend, ou en fabrique une pour les erreurs réseau. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return { status: 0, code: 'NETWORK_ERROR', message: 'Connexion au serveur impossible. Vérifiez votre réseau.' };
    }
    const body = error.error as Partial<ApiError> | null;
    if (body && typeof body === 'object' && body.code) {
      return body as ApiError;
    }
    return { status: error.status, code: 'HTTP_' + error.status, message: 'Une erreur est survenue. Réessayez.' };
  }
  return { status: -1, code: 'UNKNOWN', message: 'Une erreur inattendue est survenue.' };
}

/**
 * Reporte les erreurs de validation du serveur (fieldErrors) sur les champs du formulaire.
 * Les chemins imbriqués (« address.city ») sont pris en charge.
 *
 * @return true si au moins une erreur a été placée sur un champ
 */
export function applyFieldErrors(form: FormGroup, error: ApiError): boolean {
  let applied = false;
  for (const violation of error.fieldErrors ?? []) {
    const control: AbstractControl | null = form.get(violation.field);
    if (control) {
      control.setErrors({ server: violation.message });
      control.markAsTouched();
      applied = true;
    }
  }
  return applied;
}
