import { Routes } from '@angular/router';
import { roleGuard } from './core/auth/guards/role.guard';
import { authenticatedGuard } from './core/auth/guards/authenticated.guard';
import { roleHomeGuard } from './core/auth/guards/role-home.guard';

export const routes: Routes = [
  {
    path: 'booking/services',
    loadComponent: () =>
      import('./features/booking/step-services/step-services').then((m) => m.StepServices),
  },
  {
    path: '',
    canActivate: [roleGuard],
    data: {
      roles: ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'],
    },
    loadComponent: () => import('./features/shell/shell').then((s) => s.Shell),

    children: [
      {
        path: '',
        pathMatch: 'full',
        canActivate: [roleHomeGuard],
        children: [],
      },
      {
        path: 'appointments',
        canActivate: [roleGuard],
        data: {
          title: 'Записи',
          roles: ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder').then((p) => p.Placeholder),
      },
      {
        path: 'shifts',
        canActivate: [roleGuard],
        data: {
          title: 'Смены',
          roles: ['BARBER', 'BRANCH_ADMIN'],
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder').then((m) => m.Placeholder),
      },
      {
        path: 'employees',
        canActivate: [roleGuard],
        data: {
          title: 'Сотрудники',
          roles: ['BRANCH_ADMIN', 'SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder').then((m) => m.Placeholder),
      },
      {
        path: 'branches',
        canActivate: [roleGuard],
        data: {
          title: 'Филиалы',
          roles: ['SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./features/placeholder/placeholder').then((m) => m.Placeholder),
      },
    ],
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
