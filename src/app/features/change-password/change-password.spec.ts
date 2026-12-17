import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../core/auth/auth.service';
import { AppError } from '../../core/models/app-error';
import { NotificationService } from '../../core/notifications/notification.service';
import { PASSWORD_ERROR_TEXT } from '../../core/validation/password-rules';
import { ChangePassword } from './change-password';

describe('ChangePassword', () => {
  let authService: {
    changePassword: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let router: { navigateByUrl: ReturnType<typeof vi.fn> };
  let notificationService: { success: ReturnType<typeof vi.fn> };

  const OLD_PASSWORD = 'OldPass123';
  const NEW_PASSWORD = 'NewPass123';

  beforeEach(() => {
    authService = { changePassword: vi.fn(), logout: vi.fn() };
    router = { navigateByUrl: vi.fn().mockResolvedValue(true) };
    notificationService = { success: vi.fn() };

    TestBed.configureTestingModule({
      imports: [ChangePassword],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        { provide: NotificationService, useValue: notificationService },
      ],
    });
  });

  function createPage() {
    const fixture = TestBed.createComponent(ChangePassword);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;

    return {
      fixture,
      root,
      oldInput: root.querySelector<HTMLInputElement>('input[formControlName="oldPassword"]')!,
      newInput: root.querySelector<HTMLInputElement>('input[formControlName="newPassword"]')!,
      confirmInput: root.querySelector<HTMLInputElement>(
        'input[formControlName="confirmPassword"]'
      )!,
      submitButton: root.querySelector<HTMLButtonElement>('button[type="submit"]')!,
      logoutButton: root.querySelector<HTMLButtonElement>('button[type="button"]')!,
      form: root.querySelector<HTMLFormElement>('form')!,
    };
  }

  function fill(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function fillAll(
    page: ReturnType<typeof createPage>,
    oldPassword = OLD_PASSWORD,
    newPassword = NEW_PASSWORD,
    confirmPassword = NEW_PASSWORD
  ) {
    fill(page.oldInput, oldPassword);
    fill(page.newInput, newPassword);
    fill(page.confirmInput, confirmPassword);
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

  it('должен показывать плашку с объяснением', () => {
    const page = createPage();

    expect(page.root.querySelector('.warning-banner')?.textContent).toContain('первый вход');
  });

  it('не должен отправлять пустую форму и должен показать ошибки', async () => {
    const page = createPage();

    await submit(page);

    expect(authService.changePassword).not.toHaveBeenCalled();
    expect(page.root.textContent).toContain('Введите текущий пароль');
    expect(page.root.textContent).toContain('Введите новый пароль');
    expect(page.root.textContent).toContain('Подтвердите новый пароль');
  });

  it('не должен показывать ошибки до первой попытки отправки', () => {
    const page = createPage();

    expect(page.root.querySelector('mat-error')).toBeNull();
  });

  it('не должен отправлять слабый новый пароль и должен показать правило', async () => {
    const page = createPage();
    fillAll(page, OLD_PASSWORD, 'weak', 'weak');

    await submit(page);

    expect(authService.changePassword).not.toHaveBeenCalled();
    expect(page.root.textContent).toContain(PASSWORD_ERROR_TEXT);
  });

  it('не должен отправлять, если подтверждение не совпало', async () => {
    const page = createPage();
    fillAll(page, OLD_PASSWORD, NEW_PASSWORD, 'Another123');

    await submit(page);

    expect(authService.changePassword).not.toHaveBeenCalled();
    expect(page.root.querySelector('[role="alert"]:not(.warning-banner)')?.textContent).toContain(
      'Пароли не совпадают'
    );
  });

  it('должен отправить старый и новый пароль, показать плашку и перейти на главную', async () => {
    authService.changePassword.mockReturnValue(
      of({ accessToken: 'token', mustChangePassword: false })
    );
    const page = createPage();
    fillAll(page);

    await submit(page);

    expect(authService.changePassword).toHaveBeenCalledWith(OLD_PASSWORD, NEW_PASSWORD);
    expect(notificationService.success).toHaveBeenCalledWith('Пароль изменён');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('должен показать сообщение сервера при ответе 400 и остаться на странице', async () => {
    authService.changePassword.mockReturnValue(
      throwError(() =>
        appError(400, 'Текущий пароль неверный, просьба проверить и снова попробовать')
      )
    );
    const page = createPage();
    fillAll(page);

    await submit(page);

    expect(page.root.textContent).toContain('Текущий пароль неверный');
    expect(notificationService.success).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(page.submitButton.disabled).toBe(false);
  });

  it('должен показать первую ошибку поля при ответе 400 с validationErrors', async () => {
    authService.changePassword.mockReturnValue(
      throwError(() =>
        appError(400, 'Ошибка валидации', [{ field: 'newPassword', message: 'Слабый пароль' }])
      )
    );
    const page = createPage();
    fillAll(page);

    await submit(page);

    expect(page.root.textContent).toContain('Слабый пароль');
  });

  it('не должен дублировать в форме ошибки, о которых уже сообщил перехватчик (422)', async () => {
    authService.changePassword.mockReturnValue(
      throwError(() => appError(422, 'Что-то пошло не так'))
    );
    const page = createPage();
    fillAll(page);

    await submit(page);

    expect(page.root.textContent).not.toContain('Что-то пошло не так');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(page.submitButton.disabled).toBe(false);
  });

  it('должен блокировать кнопку и не отправлять повторно, пока идёт запрос', async () => {
    const response = new Subject<{ accessToken: string; mustChangePassword: boolean }>();
    authService.changePassword.mockReturnValue(response);
    const page = createPage();
    fillAll(page);

    await submit(page);
    await submit(page);

    expect(authService.changePassword).toHaveBeenCalledTimes(1);
    expect(page.submitButton.disabled).toBe(true);

    response.next({ accessToken: 'token', mustChangePassword: false });
    response.complete();
    page.fixture.detectChanges();

    expect(page.submitButton.disabled).toBe(false);
  });

  it('«Выйти» должен вызвать выход и перейти на /login', () => {
    authService.logout.mockReturnValue(of(undefined));
    const page = createPage();

    page.logoutButton.click();

    expect(authService.logout).toHaveBeenCalledTimes(1);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('«Выйти» должен перейти на /login, даже если запрос выхода упал', () => {
    authService.logout.mockReturnValue(throwError(() => appError(500, 'Ошибка сервера')));
    const page = createPage();

    page.logoutButton.click();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
