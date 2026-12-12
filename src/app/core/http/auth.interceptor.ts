import { HttpErrorResponse, type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { API } from '../api/api-url';
import { AuthStore } from '../auth/auth.store';

const PUBLIC_AUTH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

function withToken(req: HttpRequest<unknown>, token: string | null) {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/**
 * Ajoute le jeton d'accès aux appels de l'API. Sur 401 TOKEN_EXPIRED, renouvelle la session une seule fois
 * puis rejoue la requête ; si le renouvellement échoue, renvoie vers la connexion.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API) || PUBLIC_AUTH.some((path) => req.url.startsWith(API + path))) {
    return next(req);
  }
  const auth = inject(AuthStore);
  const router = inject(Router);

  return next(withToken(req, auth.getAccessToken())).pipe(
    catchError((error: unknown) => {
      const expired =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        (error.error?.code === 'TOKEN_EXPIRED' || error.error?.code === 'TOKEN_INVALID');
      if (!expired || !auth.isAuthenticated()) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        switchMap((token) => next(withToken(req, token))),
        catchError((refreshError: unknown) => {
          void auth.expire(router.url);
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
