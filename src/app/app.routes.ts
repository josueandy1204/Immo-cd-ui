import type { Routes } from '@angular/router';

import { guestGuard, roleGuard,authGuard } from './core/auth/guards';

/**
 * Routes en français (URL partageables). Chaque espace est chargé à la demande :
 * un visiteur ne télécharge jamais le code de l'administration.
 */
export const routes: Routes = [
  {
    path: '',
    title: 'Immo CD — Immobilier en RDC',
    loadComponent: () => import('./features/public/home.page').then((m) => m.HomePage),
  },
  {
    path: 'annonces',
    title: 'Annonces — Immo CD',
    loadComponent: () => import('./features/public/search.page').then((m) => m.SearchPage),
  },
  {
    path: 'annonces/:id',
    title: 'Annonce — Immo CD',
    loadComponent: () => import('./features/public/property-detail.page').then((m) => m.PropertyDetailPage),
  },
  {
    path: 'connexion',
    title: 'Connexion — Immo CD',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'inscription',
    title: 'Créer un compte — Immo CD',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'admin',
    canActivate: [roleGuard('ADMIN')],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
   {
    path: 'mon-espace',
    canActivate: [roleGuard('TENANT', 'BUYER')],
    loadChildren: () => import('./features/seeker/seeker.routes').then((m) => m.SEEKER_ROUTES),
  },
  {
    path: 'proprietaire',
    canActivate: [roleGuard('PROPERTY_OWNER', 'AGENT', 'AGENCY_OWNER', 'ADMIN')],
    loadChildren: () => import('./features/owner/owner.routes').then((m) => m.OWNER_ROUTES),
  },
  
  {
    path: 'compte',
    title: 'Mon compte — Immo CD',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account.page').then((m) => m.AccountPage),
  },
  
  { path: '**', redirectTo: '' },
];
