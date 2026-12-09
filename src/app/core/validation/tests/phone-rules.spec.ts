import { describe, expect, it } from 'vitest';

import { PHONE_PATTERN } from '../phone-rules';

describe('PHONE_PATTERN', () => {
  it.each(['500500500', '0500500500', '996500500500', '050050050'])(
    'принимает допустимый номер %s',
    (phone) => {
      expect(PHONE_PATTERN.test(phone)).toBe(true);
    }
  );

  it.each([
    ['11 цифр', '05005005001'],
    ['10 цифр без нуля', '5005005001'],
    ['12 цифр не с 996', '995500500500'],
    ['8 цифр', '50050050'],
    ['с плюсом', '+996500500500'],
    ['с пробелами', '0500 500 500'],
    ['с дефисами', '0500-500-500'],
    ['с буквами', '05005005ab'],
    ['пустая строка', ''],
  ])('отклоняет номер: %s', (_name, phone) => {
    expect(PHONE_PATTERN.test(phone)).toBe(false);
  });
});
