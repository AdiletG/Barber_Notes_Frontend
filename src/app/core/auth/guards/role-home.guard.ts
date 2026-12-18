import { Router, UrlTree } from '@angular/router';
import { TokenStoreService } from '../token-store.service';
import { inject } from '@angular/core';
import { ROLE_HOME_ROUTES } from '../role-home';

export function roleHomeGuard(): boolean | UrlTree {
  const tokenService = inject(TokenStoreService);
  const router = inject(Router);
  const role = tokenService.claims()?.role;

  if (!role) {
    return router.createUrlTree(['/login']);
  }

  const path = ROLE_HOME_ROUTES[role];

  if (!path) {
    return router.createUrlTree(['/login']);
  }

  return router.createUrlTree([path]);
}
