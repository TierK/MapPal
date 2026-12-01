import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.page').then((m) => m.HomePageComponent),
    title: 'MapPal — Explore',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
