import type { Routes } from '@angular/router';

/** Administration (rôle ADMIN). */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Administration — Immo CD',
    loadComponent: () => import('./admin-dashboard.page').then((m) => m.AdminDashboardPage),
  },
  {
    path: 'moderation',
    title: 'Modération — Immo CD',
    loadComponent: () => import('./moderation.page').then((m) => m.ModerationPage),
  },
  {
    path: 'utilisateurs',
    title: 'Utilisateurs — Immo CD',
    loadComponent: () => import('./users.page').then((m) => m.UsersPage),
  },
];
