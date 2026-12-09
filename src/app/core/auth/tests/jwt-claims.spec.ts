import { describe, expect, it } from 'vitest';

import { readJwtClaims } from '../jwt-claims';

function encode(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeToken(payload: object): string {
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('readJwtClaims', () => {
  it('должен читать роль, филиал и барбера из токена барбера', () => {
    const token = makeToken({
      role: 'BARBER',
      mustChangePassword: false,
      branchId: 'branch-1',
      barberId: 'barber-1',
    });

    expect(readJwtClaims(token)).toEqual({
      role: 'BARBER',
      mustChangePassword: false,
      branchId: 'branch-1',
      barberId: 'barber-1',
    });
  });

  it('должен оставлять branchId и barberId пустыми у суперадмина', () => {
    const claims = readJwtClaims(makeToken({ role: 'SUPER_ADMIN', mustChangePassword: true }));

    expect(claims?.role).toBe('SUPER_ADMIN');
    expect(claims?.mustChangePassword).toBe(true);
    expect(claims?.branchId).toBeUndefined();
    expect(claims?.barberId).toBeUndefined();
  });

  it('должен читать символы - и _ из варианта base64url', () => {
    const token = makeToken({
      role: 'BRANCH_ADMIN',
      mustChangePassword: false,
      branchId: '?????>>>>>',
    });

    expect(token).toMatch(/[-_]/);
    expect(readJwtClaims(token)?.branchId).toBe('?????>>>>>');
  });

  it('должен возвращать null для пустого токена', () => {
    expect(readJwtClaims(null)).toBeNull();
    expect(readJwtClaims('')).toBeNull();
  });

  it('должен возвращать null, если в токене не три части', () => {
    expect(readJwtClaims('abc')).toBeNull();
    expect(readJwtClaims('a.b')).toBeNull();
  });

  it('должен возвращать null, если содержимое не читается', () => {
    expect(readJwtClaims('a.!!!.c')).toBeNull();
    expect(readJwtClaims('a.bm90IGpzb24.c')).toBeNull();
  });

  it('должен возвращать null для неизвестной роли', () => {
    expect(readJwtClaims(makeToken({ role: 'HACKER', mustChangePassword: false }))).toBeNull();
  });

  it('должен возвращать null, если mustChangePassword не логическое значение', () => {
    expect(readJwtClaims(makeToken({ role: 'BARBER' }))).toBeNull();
    expect(readJwtClaims(makeToken({ role: 'BARBER', mustChangePassword: 'false' }))).toBeNull();
  });
});
