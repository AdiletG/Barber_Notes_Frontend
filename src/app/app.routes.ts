import { Routes } from '@angular/router';
import { roleGuard } from './core/auth/guards/role.guard';
import { authenticatedGuard } from './core/auth/guards/authenticated.guard';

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
    loadComponent: () => import('./features/login/login').then((login) => login.Login),
  },
  {
    path: 'change-password',
    canActivate: [authenticatedGuard],
    loadComponent: () =>
      import('./features/change-password/change-password').then((change) => change.ChangePassword),
  },
];
