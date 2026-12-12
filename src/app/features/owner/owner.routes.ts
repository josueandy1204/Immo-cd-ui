import type { Routes } from '@angular/router';

/** Espace annonceur (propriétaires, agents, agences ; accessible aussi à l'administrateur). */
export const OWNER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Tableau de bord — Immo CD',
    loadComponent: () => import('./owner-dashboard.page').then((m) => m.OwnerDashboardPage),
  },
  {
    path: 'annonces',
    title: 'Mes annonces — Immo CD',
    loadComponent: () => import('./my-listings.page').then((m) => m.MyListingsPage),
  },
  {
    path: 'nouvelle',
    title: 'Publier une annonce — Immo CD',
    loadComponent: () => import('./listing-form.page').then((m) => m.ListingFormPage),
  },
  {
    path: 'annonces/:id',
    title: "Gérer l'annonce — Immo CD",
    loadComponent: () => import('./manage-listing.page').then((m) => m.ManageListingPage),
  },
  {
    path: 'annonces/:id/modifier',
    title: "Modifier l'annonce — Immo CD",
    loadComponent: () => import('./listing-form.page').then((m) => m.ListingFormPage),
  },
  {
    path: 'visites',
    title: 'Visites reçues — Immo CD',
    loadComponent: () => import('./received-visits.page').then((m) => m.ReceivedVisitsPage),
  },
];
