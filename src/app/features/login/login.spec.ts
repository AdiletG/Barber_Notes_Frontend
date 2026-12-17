import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../core/auth/auth.service';
import { AppError } from '../../core/models/app-error';
import { Login } from './login';

describe('Login', () => {
  let authService: { login: ReturnType<typeof vi.fn> };
  let router: { navigateByUrl: ReturnType<typeof vi.fn> };
  let queryParams: Record<string, string>;

  beforeEach(() => {
    authService = { login: vi.fn() };
    router = { navigateByUrl: vi.fn().mockResolvedValue(true) };
    queryParams = {};

    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              get queryParamMap() {
                return convertToParamMap(queryParams);
              },
            },
          },
        },
      ],
    });
  });

  function createPage() {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    return {
      fixture,
      root,
      phoneInput: root.querySelector<HTMLInputElement>('input[type="tel"]')!,
      passwordInput: root.querySelector<HTMLInputElement>('input[type="password"]')!,
      button: root.querySelector<HTMLButtonElement>('button[type="submit"]')!,
      form: root.querySelector<HTMLFormElement>('form')!,
    };
  }

  function fill(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(page: ReturnType<typeof createPage>) {
    page.form.dispatchEvent(new Event('submit'));
    page.fixture.detectChanges();
    await page.fixture.whenStable();
    page.fixture.detectChanges();
  }

  function appError(status: number, message: string, fieldErrors: AppError['fieldErrors'] = []) {
    const error: AppError = { status, error: 'ERROR', message, fieldErrors };
    return error;
  }

  it('не должен отправлять пустую форму и должен показать ошибки', async () => {
    const page = createPage();

    await submit(page);

    expect(authService.login).not.toHaveBeenCalled();
    expect(page.root.textContent).toContain('Введите телефон');
    expect(page.root.textContent).toContain('Введите пароль');
  });

  it('не должен показывать ошибки до первой попытки отправки', () => {
    const page = createPage();

    expect(page.root.querySelector('mat-error')).toBeNull();
  });

  it('не должен отправлять телефон в неверном формате', async () => {
    const page = createPage();
    fill(page.phoneInput, '+996500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);

    expect(authService.login).not.toHaveBeenCalled();
    expect(page.root.querySelector('mat-error')).not.toBeNull();
  });

  it('должен отправить данные и перейти на главную при успешном входе', async () => {
    authService.login.mockReturnValue(of({ accessToken: 'token', mustChangePassword: false }));
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);

    expect(authService.login).toHaveBeenCalledWith('0500500500', 'secret');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('должен вернуть на адрес из returnUrl после входа', async () => {
    queryParams = { returnUrl: '/dev-check' };
    authService.login.mockReturnValue(of({ accessToken: 'token', mustChangePassword: false }));
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);

    expect(router.navigateByUrl).toHaveBeenCalledWith('/dev-check');
  });

  it('должен вести на /change-password, если нужно сменить пароль, и игнорировать returnUrl', async () => {
    queryParams = { returnUrl: '/dev-check' };
    authService.login.mockReturnValue(of({ accessToken: 'token', mustChangePassword: true }));
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);

    expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/change-password');
  });

  it.each(['//evil.com', 'https://evil.com', '/\\evil.com'])(
    'должен идти на / при опасном returnUrl %s',
    async (returnUrl) => {
      queryParams = { returnUrl };
      authService.login.mockReturnValue(of({ accessToken: 'token', mustChangePassword: false }));
      const page = createPage();
      fill(page.phoneInput, '0500500500');
      fill(page.passwordInput, 'secret');

      await submit(page);

      expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    }
  );

  it('должен показать сообщение сервера при неверных данных (401)', async () => {
    authService.login.mockReturnValue(
      throwError(() => appError(401, 'Неверный телефон или пароль'))
    );
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'wrong');

    await submit(page);

    expect(page.root.querySelector('[role="alert"]')?.textContent).toContain(
      'Неверный телефон или пароль'
    );
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(page.button.disabled).toBe(false);
  });

  it('должен показать первую ошибку поля при ответе 400', async () => {
    authService.login.mockReturnValue(
      throwError(() =>
        appError(400, 'Ошибка валидации', [{ field: 'phoneNumber', message: 'Неверный номер' }])
      )
    );
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);

    expect(page.root.querySelector('[role="alert"]')?.textContent).toContain('Неверный номер');
  });

  it('не должен дублировать в форме ошибки, о которых уже сообщил перехватчик (422)', async () => {
    authService.login.mockReturnValue(
      throwError(() => appError(422, 'Аккаунт временно заблокирован'))
    );
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);

    expect(page.root.querySelector('[role="alert"]')).toBeNull();
    expect(page.button.disabled).toBe(false);
  });

  it('должен блокировать кнопку и не отправлять повторно, пока идёт запрос', async () => {
    const response = new Subject<{ accessToken: string; mustChangePassword: boolean }>();
    authService.login.mockReturnValue(response);
    const page = createPage();
    fill(page.phoneInput, '0500500500');
    fill(page.passwordInput, 'secret');

    await submit(page);
    await submit(page);

    expect(authService.login).toHaveBeenCalledTimes(1);
    expect(page.button.disabled).toBe(true);

    response.next({ accessToken: 'token', mustChangePassword: false });
    response.complete();
    page.fixture.detectChanges();

    expect(page.button.disabled).toBe(false);
  });
});
