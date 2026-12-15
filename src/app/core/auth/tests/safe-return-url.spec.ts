import { describe, expect, it } from 'vitest';

import { safeReturnUrl } from '../safe-return-url';

describe('getSafeReturnUrl', () => {
  it.each([
    ['/dev-check', '/dev-check'],
    ['/a?x=1', '/a?x=1'],
    ['/a/b#part', '/a/b#part'],
  ])('должен пропускать внутренний адрес %s', (input, expected) => {
    expect(safeReturnUrl(input)).toBe(expected);
  });

  it.each([
    null,
    '',
    'dev-check',
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/login',
    '/login?returnUrl=%2F',
  ])('должен возвращать / для опасного или лишнего значения %j', (input) => {
    expect(safeReturnUrl(input)).toBe('/');
  });
});
