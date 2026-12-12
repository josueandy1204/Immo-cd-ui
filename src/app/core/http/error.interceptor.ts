import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { Notifier } from '../ui/notifier.service';

import { toApiError } from './api-error';
import { SILENT } from './http-context';

/** Codes gérés par les écrans eux-mêmes (formulaires, session) : pas de toast global. */
const HANDLED_BY_SCREEN = new Set([
  'VALIDATION_ERROR',
  'TOKEN_EXPIRED',
  'TOKEN_INVALID',
  'REFRESH_TOKEN_INVALID',
  'INVALID_CREDENTIALS',
  'ACCOUNT_DISABLED',
  'EMAIL_ALREADY_USED',
  'INVALID_PASSWORD',
]);

/** Affiche un message clair (en français, fourni par l'API) pour toute erreur non gérée par l'écran. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifier = inject(Notifier);
  return next(req).pipe(
    catchError((error: unknown) => {
      const apiError = toApiError(error);
      if (!req.context.get(SILENT) && !HANDLED_BY_SCREEN.has(apiError.code)) {
        void notifier.error(apiError.message);
      }
      return throwError(() => error);
    }),
  );
};
