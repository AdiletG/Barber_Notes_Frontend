import { Routes } from '@angular/router';
import { roleGuard } from './core/auth/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [roleGuard],
    data: {
      roles: ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'],
    },
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'dev-check',
    canActivate: [roleGuard],
    data: {
      roles: ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'],
    },
    loadComponent: () => import('./features/dev-check/dev-check').then((m) => m.DevCheck),
  },
  {
    path: 'login',
    canActivate: [roleGuard],
    data: {
      roles: ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'],
    },
    loadComponent: () => import('./features/login/login').then((login) => login.Login),
  },
];
