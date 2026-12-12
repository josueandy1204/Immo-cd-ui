import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import type { Role } from '../api/models';

import { AuthStore } from './auth.store';

/**
 * Gardes de navigation. Elles évitent d'afficher un écran inutilisable ; la sécurité réelle reste
 * entièrement côté API (chaque route vérifie le jeton et le rôle).
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated()
    ? true
    : inject(Router).createUrlTree(['/connexion'], { queryParams: { redirect: state.url } });
};

export const roleGuard =
  (...roles: Role[]): CanActivateFn =>
  (_route, state) => {
    const auth = inject(AuthStore);
    const router = inject(Router);
    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/connexion'], { queryParams: { redirect: state.url } });
    }
    return auth.hasRole(...roles) ? true : router.createUrlTree(['/']);
  };

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated() ? inject(Router).createUrlTree([homeFor(auth.role())]) : true;
};

/** Page d'accueil de chaque rôle après connexion. */
export function homeFor(role: Role | null): string {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'AGENCY_OWNER':
    case 'AGENT':
    case 'PROPERTY_OWNER':
      return '/proprietaire';
    case 'BUYER':
    case 'TENANT':
      return '/mon-espace';
    default:
      return '/';
  }
}
