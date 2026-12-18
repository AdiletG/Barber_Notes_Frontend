import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TokenStoreService } from '../../token-store.service';
import { roleHomeGuard } from '../role-home.guard';

describe('roleHomeGuard', () => {
  let tokenStore: { claims: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    tokenStore = {
      claims: vi.fn().mockReturnValue({ role: 'BARBER', mustChangePassword: false }),
    };

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: TokenStoreService, useValue: tokenStore }],
    });
  });

  function run() {
    return TestBed.runInInjectionContext(() => roleHomeGuard());
  }

  function serialize(result: unknown): string {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  it.each([
    ['BARBER', '/appointments'],
    ['BRANCH_ADMIN', '/appointments'],
    ['SUPER_ADMIN', '/branches'],
  ])('должен вести роль %s на её стартовую страницу %s', (role, expected) => {
    tokenStore.claims.mockReturnValue({ role, mustChangePassword: false });

    expect(serialize(run())).toBe(expected);
  });

  it('должен вести на /login, если у роли нет стартовой страницы', () => {
    tokenStore.claims.mockReturnValue({ role: 'CUSTOMER', mustChangePassword: false });

    expect(serialize(run())).toBe('/login');
  });

  it('должен вести на /login, если данные токена не прочитались', () => {
    tokenStore.claims.mockReturnValue(null);

    expect(serialize(run())).toBe('/login');
  });
});
