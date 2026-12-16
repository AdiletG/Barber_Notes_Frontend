import {Router, RouterStateSnapshot, UrlTree} from '@angular/router';
import {inject} from '@angular/core';
import {TokenStoreService} from '../token-store.service';

export function authenticatedGuard(
  state: RouterStateSnapshot
): boolean | UrlTree {

  const tokenService = inject(TokenStoreService);
  const router = inject(Router);

  if (!tokenService.hasToken()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  return true;
}
