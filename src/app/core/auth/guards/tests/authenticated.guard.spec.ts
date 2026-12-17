import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TokenStoreService } from '../../token-store.service';
import { authenticatedGuard } from '../authenticated.guard';

describe('authenticatedGuard', () => {
  let tokenStore: { hasToken: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    tokenStore = { hasToken: vi.fn().mockReturnValue(true) };

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: TokenStoreService, useValue: tokenStore }],
    });
  });

  function run(url = '/change-password') {
    const route = {} as ActivatedRouteSnapshot;
    const state = { url } as RouterStateSnapshot;

    return TestBed.runInInjectionContext(() => authenticatedGuard(route, state));
  }

  function serialize(result: unknown): string {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  it('должен пускать, если токен есть', () => {
    expect(run()).toBe(true);
  });

  it('должен вести на /login с returnUrl, если токена нет', () => {
    tokenStore.hasToken.mockReturnValue(false);

    expect(serialize(run('/change-password'))).toBe('/login?returnUrl=%2Fchange-password');
  });
});
