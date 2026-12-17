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
import { roleGuard } from '../role.guard';

describe('roleGuard', () => {
  let tokenStore: { hasToken: ReturnType<typeof vi.fn>; claims: ReturnType<typeof vi.fn> };

  const STAFF = ['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'];

  beforeEach(() => {
    tokenStore = {
      hasToken: vi.fn().mockReturnValue(true),
      claims: vi.fn().mockReturnValue({ role: 'BARBER', mustChangePassword: false }),
    };

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: TokenStoreService, useValue: tokenStore }],
    });
  });

  function run(url = '/dev-check', roles: string[] = STAFF) {
    const route = { data: { roles } } as unknown as ActivatedRouteSnapshot;
    const state = { url } as RouterStateSnapshot;

    return TestBed.runInInjectionContext(() => roleGuard(route, state));
  }

  function serialize(result: unknown): string {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  it.each(STAFF)('должен пускать роль %s', (role) => {
    tokenStore.claims.mockReturnValue({ role, mustChangePassword: false });

    expect(run()).toBe(true);
  });

  it('должен вести на /login с returnUrl, если токена нет', () => {
    tokenStore.hasToken.mockReturnValue(false);

    expect(serialize(run('/dev-check'))).toBe('/login?returnUrl=%2Fdev-check');
  });

  it('должен сохранять параметры адреса в returnUrl', () => {
    tokenStore.hasToken.mockReturnValue(false);

    expect(serialize(run('/a?x=1'))).toBe('/login?returnUrl=%2Fa%3Fx%3D1');
  });

  it('должен вести на /login без returnUrl, если роль не подходит', () => {
    tokenStore.claims.mockReturnValue({ role: 'CUSTOMER', mustChangePassword: false });

    expect(serialize(run())).toBe('/login');
  });

  it('должен вести на /login, если данные токена не прочитались', () => {
    tokenStore.claims.mockReturnValue(null);

    expect(serialize(run())).toBe('/login');
  });

  it('не должен пускать никого, если список ролей маршрута не задан', () => {
    expect(serialize(run('/x', []))).toBe('/login');
  });

  it('должен вести на /change-password, если нужно сменить пароль', () => {
    tokenStore.claims.mockReturnValue({ role: 'BARBER', mustChangePassword: true });

    expect(serialize(run('/dev-check'))).toBe('/change-password');
  });

  it('должен вести на /change-password для любой роли с флагом смены пароля', () => {
    tokenStore.claims.mockReturnValue({ role: 'SUPER_ADMIN', mustChangePassword: true });

    expect(serialize(run('/'))).toBe('/change-password');
  });
});
