import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../../../environments/environment';
import { TokenStoreService } from '../../auth/token-store.service';
import { AppError } from '../../models/app-error';
import { NotificationService } from '../../notifications/notification.service';
import { authInterceptor } from '../auth.interceptor';
import { errorInterceptor } from '../error.interceptor';
import { refreshInterceptor } from '../refresh.interceptor';

const DATA_URL = `${environment.apiUrl}/api/v1/appointments`;
const REFRESH_URL = `${environment.apiUrl}/api/v1/auth/refresh`;
const LOGIN_URL = `${environment.apiUrl}/api/v1/auth/staff-login`;
const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };

describe('RefreshInterceptor', () => {
  let http: HttpClient;
  let tokenStore: TokenStoreService;
  let httpTestingController: HttpTestingController;
  let notificationService: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    notificationService = { error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(
          withInterceptors([authInterceptor, errorInterceptor, refreshInterceptor])
        ),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: notificationService },
      ],
    });

    http = TestBed.inject(HttpClient);
    tokenStore = TestBed.inject(TokenStoreService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    tokenStore.clearToken();
  });

  it('при 401 должен обновить токен и повторить запрос с новым токеном', () => {
    tokenStore.setToken('old');
    let result: unknown;

    http.get(DATA_URL).subscribe((response) => (result = response));

    const first = httpTestingController.expectOne(DATA_URL);
    expect(first.request.headers.get('Authorization')).toBe('Bearer old');
    first.flush({}, UNAUTHORIZED);

    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'new', mustChangePassword: false });

    const retry = httpTestingController.expectOne(DATA_URL);
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new');
    retry.flush({ ok: true });

    expect(result).toEqual({ ok: true });
    expect(tokenStore.token()).toBe('new');
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('при пяти одновременных 401 должен отправить один refresh и повторить все запросы', () => {
    tokenStore.setToken('old');
    const results: unknown[] = [];

    for (let i = 0; i < 5; i++) {
      http.get(DATA_URL).subscribe((response) => results.push(response));
    }

    const firsts = httpTestingController.match(DATA_URL);
    expect(firsts).toHaveLength(5);
    firsts.forEach((request) => request.flush({}, UNAUTHORIZED));

    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'new', mustChangePassword: false });

    const retries = httpTestingController.match(DATA_URL);
    expect(retries).toHaveLength(5);
    retries.forEach((request) => {
      expect(request.request.headers.get('Authorization')).toBe('Bearer new');
      request.flush({ ok: true });
    });

    expect(results).toHaveLength(5);
  });

  it('если refresh не удался, должен отдать 401 всем запросам и показать одно уведомление', () => {
    tokenStore.setToken('old');
    const statuses: number[] = [];

    for (let i = 0; i < 3; i++) {
      http.get(DATA_URL).subscribe({ error: (error: AppError) => statuses.push(error.status) });
    }

    httpTestingController.match(DATA_URL).forEach((request) => request.flush({}, UNAUTHORIZED));
    httpTestingController.expectOne(REFRESH_URL).flush({}, UNAUTHORIZED);

    expect(statuses).toEqual([401, 401, 401]);
    expect(tokenStore.hasToken()).toBe(false);
    expect(notificationService.error).toHaveBeenCalledTimes(1);
    expect(notificationService.error).toHaveBeenCalledWith('Сессия истекла, войдите снова');
  });

  it('не должен обновлять токен для запроса без токена', () => {
    let status: number | undefined;

    http.get(DATA_URL).subscribe({ error: (error: AppError) => (status = error.status) });
    httpTestingController.expectOne(DATA_URL).flush({}, UNAUTHORIZED);

    expect(status).toBe(401);
    expect(notificationService.error).not.toHaveBeenCalled();
  });

  it('не должен обновлять токен при 401 на запросе входа', () => {
    let status: number | undefined;

    http.post(LOGIN_URL, {}).subscribe({ error: (error: AppError) => (status = error.status) });
    httpTestingController.expectOne(LOGIN_URL).flush({}, UNAUTHORIZED);

    expect(status).toBe(401);
  });

  it('если повтор запроса тоже вернул 401, должен отдать ошибку без второго refresh', () => {
    tokenStore.setToken('old');
    let status: number | undefined;

    http.get(DATA_URL).subscribe({ error: (error: AppError) => (status = error.status) });

    httpTestingController.expectOne(DATA_URL).flush({}, UNAUTHORIZED);
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'new', mustChangePassword: false });
    httpTestingController.expectOne(DATA_URL).flush({}, UNAUTHORIZED);

    expect(status).toBe(401);
    expect(tokenStore.hasToken()).toBe(false);
    expect(notificationService.error).toHaveBeenCalledTimes(1);
  });

  it('не должен обновлять токен при ошибке, отличной от 401', () => {
    tokenStore.setToken('old');
    let status: number | undefined;

    http.get(DATA_URL).subscribe({ error: (error: AppError) => (status = error.status) });
    httpTestingController
      .expectOne(DATA_URL)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
    expect(tokenStore.token()).toBe('old');
  });
});
