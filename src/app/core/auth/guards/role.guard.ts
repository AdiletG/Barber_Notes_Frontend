import { inject } from '@angular/core';
import { TokenStoreService } from '../token-store.service';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { UserRole } from '../../models/enums';
import { ROLE_HOME_ROUTES } from '../role-home';

export function roleGuard(
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
): boolean | UrlTree {
  const tokenService = inject(TokenStoreService);
  const router = inject(Router);

  if (!tokenService.hasToken()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  const roles = route.data['roles'] as UserRole[];
  const claims = tokenService.claims();

  if (!claims) {
    return router.createUrlTree(['/login']);
  }

  if (claims.mustChangePassword) {
    return router.createUrlTree(['/change-password']);
  }

  const role: UserRole = claims.role;
  const homePath = ROLE_HOME_ROUTES[role];

  if (!homePath) {
    return router.createUrlTree(['/login']);
  }

  if (!roles || roles.length === 0) {
    return router.createUrlTree(['/login']);
  }

  if (!roles.includes(role)) {
    return router.createUrlTree([homePath]);
  }
  return true;
}
