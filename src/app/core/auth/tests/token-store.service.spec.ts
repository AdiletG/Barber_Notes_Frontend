import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { TokenStoreService } from '../token-store.service';

function encode(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeToken(payload: object): string {
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('TokenStoreService', () => {
  let store: TokenStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(TokenStoreService);
  });

  it('должен быть пустым до входа', () => {
    expect(store.token()).toBeNull();
    expect(store.hasToken()).toBe(false);
    expect(store.claims()).toBeNull();
  });

  it('должен выдавать данные из токена после setToken', () => {
    store.setToken(makeToken({ role: 'BARBER', mustChangePassword: false, branchId: 'branch-1' }));

    expect(store.hasToken()).toBe(true);
    expect(store.claims()?.role).toBe('BARBER');
    expect(store.claims()?.branchId).toBe('branch-1');
  });

  it('должен сбрасывать данные после clearToken', () => {
    store.setToken(makeToken({ role: 'BARBER', mustChangePassword: false }));
    store.clearToken();

    expect(store.hasToken()).toBe(false);
    expect(store.claims()).toBeNull();
  });

  it('должен обновлять данные при смене токена', () => {
    store.setToken(makeToken({ role: 'BARBER', mustChangePassword: false }));
    store.setToken(makeToken({ role: 'SUPER_ADMIN', mustChangePassword: true }));

    expect(store.claims()?.role).toBe('SUPER_ADMIN');
    expect(store.claims()?.mustChangePassword).toBe(true);
  });

  it('должен считать токен без читаемых данных непригодным для claims, хотя hasToken равен true', () => {
    store.setToken('not-a-jwt');

    expect(store.hasToken()).toBe(true);
    expect(store.claims()).toBeNull();
  });

  it('должен возвращать один и тот же объект, пока токен не менялся', () => {
    store.setToken(makeToken({ role: 'BARBER', mustChangePassword: false }));

    expect(store.claims()).toBe(store.claims());
  });
});
