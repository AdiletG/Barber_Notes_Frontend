import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../core/auth/auth.service';
import { TokenStoreService } from '../../core/auth/token-store.service';
import { Shell } from './shell';

describe('Shell', () => {
  let tokenStore: { claims: ReturnType<typeof vi.fn> };
  let authService: { logout: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    tokenStore = {
      claims: vi.fn().mockReturnValue({ role: 'BARBER', mustChangePassword: false }),
    };
    authService = { logout: vi.fn().mockReturnValue(of(undefined)) };

    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([]),
        { provide: TokenStoreService, useValue: tokenStore },
        { provide: AuthService, useValue: authService },
      ],
    });
  });

  function render(role: string | null) {
    tokenStore.claims.mockReturnValue(role ? { role, mustChangePassword: false } : null);

    const fixture = TestBed.createComponent(Shell);
    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  function menuTitles(element: HTMLElement): string[] {
    return Array.from(element.querySelectorAll('nav a')).map(
      (link) => link.textContent?.trim() ?? ''
    );
  }

  it.each([
    ['BARBER', ['Записи', 'Смены']],
    ['BRANCH_ADMIN', ['Записи', 'Смены', 'Сотрудники']],
    ['SUPER_ADMIN', ['Записи', 'Сотрудники', 'Филиалы']],
  ])('должен показывать меню роли %s', (role, expected) => {
    expect(menuTitles(render(role))).toEqual(expected);
  });

  it('не должен показывать пунктов, если роль не прочиталась', () => {
    expect(menuTitles(render(null))).toEqual([]);
  });

  it('должен вести пункты меню на свои адреса', () => {
    const links = Array.from(render('SUPER_ADMIN').querySelectorAll('nav a'));

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/appointments',
      '/employees',
      '/branches',
    ]);
  });

  it('кнопка «Выйти» должна вызвать выход и перейти на /login', () => {
    const element = render('BARBER');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    element.querySelector<HTMLButtonElement>('nav button')?.click();

    expect(authService.logout).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('должен перейти на /login, даже если выход на сервере не удался', () => {
    authService.logout.mockReturnValue(throwError(() => new Error('network')));
    const element = render('BARBER');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    element.querySelector<HTMLButtonElement>('nav button')?.click();

    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
