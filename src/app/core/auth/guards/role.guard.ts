import { inject } from '@angular/core';
import { TokenStoreService } from '../token-store.service';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { UserRole } from '../../models/enums';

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

  if(tokenService.hasToken() && claims.mustChangePassword) {
    return router.createUrlTree(['/changePassword'], { queryParams: { returnUrl: state.url } });
  }

  if (!claims) {
    return router.createUrlTree(['/login']);
  }

  const role: UserRole = claims.role;

  if (!roles || roles.length === 0) {
    return router.createUrlTree(['/login']);
  }

  if (!roles || !roles.includes(role)) {
    return router.createUrlTree(['/login']);
  }
  return true;
}
