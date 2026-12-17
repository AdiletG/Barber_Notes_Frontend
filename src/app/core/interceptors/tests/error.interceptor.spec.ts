import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NotificationService } from '../../notifications/notification.service';
import { TokenStoreService } from '../../auth/token-store.service';
import { errorInterceptor } from '../error.interceptor';
import { ToAppErrorMapper } from '../to-app-error';

describe('ErrorInterceptor', () => {
  let http: HttpClient;
  let httpTestingController: HttpTestingController;

  let notificationService: { error: ReturnType<typeof vi.fn> };
  let tokenStore: {
    clearToken: ReturnType<typeof vi.fn>;
    hasToken: ReturnType<typeof vi.fn>;
    claims: ReturnType<typeof vi.fn>;
  };
  let router: { navigateByUrl: ReturnType<typeof vi.fn> };

  const API_URL = 'http://localhost:8101';

  beforeEach(() => {
    notificationService = {
      error: vi.fn(),
    };

    tokenStore = {
      clearToken: vi.fn(),
      hasToken: vi.fn().mockReturnValue(true),
      claims: vi.fn().mockReturnValue({ role: 'BARBER', mustChangePassword: false }),
    };

    router = {
      navigateByUrl: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),

        {
          provide: NotificationService,
          useValue: notificationService,
        },
        {
          provide: TokenStoreService,
          useValue: tokenStore,
        },
        {
          provide: Router,
          useValue: router,
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('должен выбрасывать AppError и показывать уведомление при статусе 422', () => {
    const errors: unknown[] = [];

    http.get(`${API_URL}/api/v1/appointments`).subscribe({
      error: (error) => errors.push(error),
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/appointments`);

    request.flush(
      {
        status: 422,
        error: 'BUSINESS_RULE_VIOLATION',
        message: 'Дата записи не может быть в прошлом',
      },
      {
        status: 422,
        statusText: 'Unprocessable Entity',
      }
    );

    expect(errors[0]).toEqual(
      expect.objectContaining({
        status: 422,
        error: 'BUSINESS_RULE_VIOLATION',
      })
    );

    expect(notificationService.error).toHaveBeenCalledWith('Дата записи не может быть в прошлом');
  });

  it('не должен показывать уведомление при статусе 400 с validationErrors', () => {
    const errors: unknown[] = [];

    http.get(`${API_URL}/api/v1/appointments`).subscribe({
      error: (error) => errors.push(error),
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/appointments`);

    request.flush(
      {
        status: 400,
        error: 'VALIDATION_ERROR',
        message: 'Проверьте введённые данные',
        validationErrors: [
          {
            field: 'phone',
            message: 'Некорректный номер телефона',
          },
        ],
      },
      {
        status: 400,
        statusText: 'Bad Request',
      }
    );

    expect(errors[0]).toEqual(
      expect.objectContaining({
        status: 400,
        error: 'VALIDATION_ERROR',
      })
    );

    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('должен показывать уведомление при статусе 400 без validationErrors', () => {
    http.get(`${API_URL}/api/v1/appointments`).subscribe({
      error: (error: unknown) => {
        expect(error).toBeDefined();
      },
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/appointments`);

    request.flush(
      {
        status: 400,
        error: 'INVALID_INPUT',
        message: 'Некорректные входные данные',
      },
      {
        status: 400,
        statusText: 'Bad Request',
      }
    );

    expect(notificationService.error).toHaveBeenCalledWith('Некорректные входные данные');
  });

  it('должен показывать время ожидания при статусе 429', () => {
    http.get(`${API_URL}/api/v1/appointments`).subscribe({
      error: (error: unknown) => {
        expect(error).toBeDefined();
      },
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/appointments`);

    request.flush(
      {
        status: 429,
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Слишком много запросов. Повторите попытку позже.',
      },
      {
        status: 429,
        statusText: 'Too Many Requests',
        headers: new HttpHeaders({
          'Retry-After': '30',
        }),
      }
    );

    expect(notificationService.error).toHaveBeenCalledWith(
      'Слишком много запросов. Повторите попытку через 30 сек.'
    );
  });

  it('должен показывать message бэкенда при 429 без Retry-After', () => {
    http.get(`${API_URL}/api/v1/appointments`).subscribe({ error: () => undefined });

    httpTestingController.expectOne(`${API_URL}/api/v1/appointments`).flush(
      {
        status: 429,
        error: 'OTP_COOLDOWN_ACTIVE',
        message: 'Повторный код можно запросить позже.',
      },
      { status: 429, statusText: 'Too Many Requests' }
    );

    expect(notificationService.error).toHaveBeenCalledWith('Повторный код можно запросить позже.');
  });

  it('не должен очищать токен и показывать уведомление при 401 на refresh', () => {
    http.post(`${API_URL}/api/v1/auth/refresh`, {}).subscribe({
      error: (error: unknown) => {
        expect(error).toBeDefined();
      },
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/auth/refresh`);

    request.flush(
      {
        status: 401,
        error: 'UNAUTHORIZED',
        message: 'Ошибка обновления токена',
      },
      {
        status: 401,
        statusText: 'Unauthorized',
      }
    );

    expect(tokenStore.clearToken).not.toHaveBeenCalled();
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('должен очищать токен и показывать уведомление при 401 на другом адресе API', () => {
    http.get(`${API_URL}/api/v1/users/me`).subscribe({
      error: (error: unknown) => {
        expect(error).toBeDefined();
      },
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/users/me`);

    request.flush(
      {
        status: 401,
        error: 'UNAUTHORIZED',
        message: 'Требуется авторизация',
      },
      {
        status: 401,
        statusText: 'Unauthorized',
      }
    );

    expect(tokenStore.clearToken).toHaveBeenCalledOnce();

    expect(notificationService.error).toHaveBeenCalledWith('Сессия истекла, войдите снова');
  });

  it('не должен очищать токен и показывать уведомление при 401 на входе', () => {
    http.post(`${API_URL}/api/v1/auth/staff-login`, {}).subscribe({ error: () => undefined });

    httpTestingController
      .expectOne(`${API_URL}/api/v1/auth/staff-login`)
      .flush(
        { status: 401, error: 'INVALID_CREDENTIALS', message: 'Неверные учётные данные' },
        { status: 401, statusText: 'Unauthorized' }
      );

    expect(tokenStore.clearToken).not.toHaveBeenCalled();
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('должен показывать уведомление при отсутствии соединения', () => {
    const errors: unknown[] = [];

    http.get(`${API_URL}/api/v1/appointments`).subscribe({
      error: (error) => errors.push(error),
    });

    const request = httpTestingController.expectOne(`${API_URL}/api/v1/appointments`);

    request.error(new ProgressEvent('error'));

    expect(errors[0]).toEqual(
      expect.objectContaining({
        status: 0,
        error: 'NETWORK_ERROR',
      })
    );

    expect(notificationService.error).toHaveBeenCalledWith(
      'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз'
    );
  });

  it('не должен вмешиваться в запросы на чужие адреса', () => {
    const errors: unknown[] = [];

    const mapper = TestBed.inject(ToAppErrorMapper);
    const mapperSpy = vi.spyOn(mapper, 'map');

    http.get('https://example.com/api').subscribe({
      error: (error) => errors.push(error),
    });

    const request = httpTestingController.expectOne('https://example.com/api');

    request.flush(
      {
        message: 'External server error',
      },
      {
        status: 500,
        statusText: 'Internal Server Error',
      }
    );

    expect(errors[0]).toBeInstanceOf(HttpErrorResponse);
    expect(mapperSpy).not.toHaveBeenCalled();
    expect(notificationService.error).not.toHaveBeenCalled();
    expect(tokenStore.clearToken).not.toHaveBeenCalled();
  });

  it('не должен очищать токен и показывать уведомление при 401, если токена уже нет', () => {
    tokenStore.hasToken.mockReturnValue(false);

    http.get(`${API_URL}/api/v1/users/me`).subscribe({ error: () => undefined });

    httpTestingController
      .expectOne(`${API_URL}/api/v1/users/me`)
      .flush(
        { status: 401, error: 'UNAUTHORIZED', message: 'Требуется авторизация' },
        { status: 401, statusText: 'Unauthorized' }
      );

    expect(tokenStore.clearToken).not.toHaveBeenCalled();
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  describe('переход на вход при потере сессии', () => {
    const URL = `${API_URL}/api/v1/appointments`;

    function flush401(): void {
      httpTestingController
        .expectOne(URL)
        .flush(
          { status: 401, error: 'UNAUTHORIZED', message: 'Требуется авторизация' },
          { status: 401, statusText: 'Unauthorized' }
        );
    }

    it.each(['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN'])(
      'должен переводить на /login сотрудника с ролью %s',
      (role) => {
        tokenStore.claims.mockReturnValue({ role, mustChangePassword: false });

        http.get(URL).subscribe({ error: () => undefined });
        flush401();

        expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
        expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
      }
    );

    it('должен читать роль до очистки токена', () => {
      tokenStore.clearToken.mockImplementation(() => {
        tokenStore.claims.mockReturnValue(null);
      });

      http.get(URL).subscribe({ error: () => undefined });
      flush401();

      expect(tokenStore.clearToken).toHaveBeenCalledTimes(1);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
    });

    it('не должен переводить на /login клиента, но очищает токен и показывает плашку', () => {
      tokenStore.claims.mockReturnValue({ role: 'CUSTOMER', mustChangePassword: false });

      http.get(URL).subscribe({ error: () => undefined });
      flush401();

      expect(tokenStore.clearToken).toHaveBeenCalledTimes(1);
      expect(notificationService.error).toHaveBeenCalledTimes(1);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('не должен переводить на /login, если данные токена не прочитались', () => {
      tokenStore.claims.mockReturnValue(null);

      http.get(URL).subscribe({ error: () => undefined });
      flush401();

      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('не должен переводить на /login, если токена нет', () => {
      tokenStore.hasToken.mockReturnValue(false);

      http.get(URL).subscribe({ error: () => undefined });
      flush401();

      expect(tokenStore.clearToken).not.toHaveBeenCalled();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('не должен переводить на /login при 401 на запросе входа', () => {
      http.post(`${API_URL}/api/v1/auth/staff-login`, {}).subscribe({ error: () => undefined });

      httpTestingController
        .expectOne(`${API_URL}/api/v1/auth/staff-login`)
        .flush(
          { status: 401, error: 'INVALID_CREDENTIALS', message: 'Неверные учётные данные' },
          { status: 401, statusText: 'Unauthorized' }
        );

      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('должен переводить на /login один раз при пяти параллельных 401', () => {
      let hasToken = true;
      tokenStore.hasToken.mockImplementation(() => hasToken);
      tokenStore.clearToken.mockImplementation(() => {
        hasToken = false;
      });

      for (let i = 0; i < 5; i++) {
        http.get(URL).subscribe({ error: () => undefined });
      }

      for (const request of httpTestingController.match(URL)) {
        request.flush(
          { status: 401, error: 'UNAUTHORIZED', message: 'Требуется авторизация' },
          { status: 401, statusText: 'Unauthorized' }
        );
      }

      expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
      expect(notificationService.error).toHaveBeenCalledTimes(1);
    });
  });

  describe('принудительная смена пароля', () => {
    const URL = `${API_URL}/api/v1/appointments`;

    function flush403(code: string): void {
      httpTestingController
        .expectOne(URL)
        .flush(
          { status: 403, error: code, message: 'Необходимо сменить пароль' },
          { status: 403, statusText: 'Forbidden' }
        );
    }

    it('должен переводить на /change-password при 403 PASSWORD_CHANGE_REQUIRED', () => {
      const errors: unknown[] = [];

      http.get(URL).subscribe({ error: (error) => errors.push(error) });
      flush403('PASSWORD_CHANGE_REQUIRED');

      expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
      expect(router.navigateByUrl).toHaveBeenCalledWith('/change-password');
      expect(errors).toHaveLength(1);
    });

    it('не должен показывать плашку с ошибкой и очищать токен', () => {
      http.get(URL).subscribe({ error: () => undefined });
      flush403('PASSWORD_CHANGE_REQUIRED');

      expect(notificationService.error).not.toHaveBeenCalled();
      expect(tokenStore.clearToken).not.toHaveBeenCalled();
    });

    it('не должен переводить на /change-password при другом 403', () => {
      http.get(URL).subscribe({ error: () => undefined });
      flush403('ACCESS_DENIED');

      expect(router.navigateByUrl).not.toHaveBeenCalled();
      expect(notificationService.error).toHaveBeenCalledTimes(1);
    });
  });
});
