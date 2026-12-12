import type { Routes } from '@angular/router';

/** Espace locataire / acheteur (rôles TENANT et BUYER). */
export const SEEKER_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'favoris' },
  {
    path: 'favoris',
    title: 'Mes favoris — Immo CD',
    loadComponent: () => import('./favorites.page').then((m) => m.FavoritesPage),
  },
  {
    path: 'visites',
    title: 'Mes visites — Immo CD',
    loadComponent: () => import('./my-visits.page').then((m) => m.MyVisitsPage),
  },
  {
    path: 'alertes',
    title: 'Mes alertes — Immo CD',
    loadComponent: () => import('./saved-searches.page').then((m) => m.SavedSearchesPage),
  },
];
