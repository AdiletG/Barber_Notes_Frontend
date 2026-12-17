import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../../../environments/environment';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { AuthService } from '../auth.service';
import { TokenStoreService } from '../token-store.service';

const LOGIN_URL = `${environment.apiUrl}/api/v1/auth/staff-login`;
const LOGOUT_URL = `${environment.apiUrl}/api/v1/auth/logout`;
const REFRESH_URL = `${environment.apiUrl}/api/v1/auth/refresh`;
const CHANGE_PASSWORD_URL = `${environment.apiUrl}/api/v1/auth/change-password`;

function encode(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeToken(payload: object): string {
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let tokenStore: TokenStoreService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthService);
    tokenStore = TestBed.inject(TokenStoreService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('login должен отправлять телефон и пароль на staff-login с withCredentials', () => {
    service.login('996500100100', '<password>').subscribe();

    const request = httpTestingController.expectOne(LOGIN_URL);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ phoneNumber: '996500100100', password: '<password>' });
    expect(request.request.withCredentials).toBe(true);

    request.flush({ accessToken: 'token', mustChangePassword: false });
  });

  it('login должен класть токен в хранилище и отдавать claims', () => {
    const accessToken = makeToken({ role: 'BARBER', mustChangePassword: false });
    let result: unknown;

    service.login('996500100100', '<password>').subscribe((response) => (result = response));
    httpTestingController.expectOne(LOGIN_URL).flush({ accessToken, mustChangePassword: false });

    expect(result).toEqual({ accessToken, mustChangePassword: false });
    expect(tokenStore.token()).toBe(accessToken);
    expect(service.claims()?.role).toBe('BARBER');
  });

  it('login не должен класть токен в хранилище при ошибке', () => {
    let status: number | undefined;

    service.login('996500100100', 'wrong').subscribe({
      error: (error: HttpErrorResponse) => (status = error.status),
    });
    httpTestingController
      .expectOne(LOGIN_URL)
      .flush({ error: 'INVALID_CREDENTIALS' }, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(tokenStore.hasToken()).toBe(false);
  });

  it('logout должен отправлять запрос и очищать токен', () => {
    tokenStore.setToken(makeToken({ role: 'BARBER', mustChangePassword: false }));

    service.logout().subscribe();
    const request = httpTestingController.expectOne(LOGOUT_URL);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush(null);

    expect(tokenStore.hasToken()).toBe(false);
    expect(service.claims()).toBeNull();
  });

  it('logout должен очищать токен, даже если сервер ответил ошибкой', () => {
    tokenStore.setToken(makeToken({ role: 'BARBER', mustChangePassword: false }));

    service.logout().subscribe({ error: () => undefined });
    httpTestingController
      .expectOne(LOGOUT_URL)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(tokenStore.hasToken()).toBe(false);
  });

  it('refresh должен отправлять запрос с withCredentials и класть токен в хранилище', () => {
    const accessToken = makeToken({ role: 'BARBER', mustChangePassword: false });
    let result: unknown;

    service.refresh().subscribe((response) => (result = response));
    const request = httpTestingController.expectOne(REFRESH_URL);

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);

    request.flush({ accessToken, mustChangePassword: false });

    expect(result).toEqual({ accessToken, mustChangePassword: false });
    expect(tokenStore.token()).toBe(accessToken);
  });

  it('refresh при двух одновременных вызовах должен отправлять один запрос', () => {
    const setTokenSpy = vi.spyOn(tokenStore, 'setToken');
    const results: unknown[] = [];

    service.refresh().subscribe((response) => results.push(response));
    service.refresh().subscribe((response) => results.push(response));

    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'token', mustChangePassword: false });

    expect(results).toHaveLength(2);
    expect(results[0]).toEqual(results[1]);
    expect(setTokenSpy).toHaveBeenCalledTimes(1);
  });

  it('refresh после успеха должен отправлять новый запрос', () => {
    service.refresh().subscribe();
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'first', mustChangePassword: false });

    service.refresh().subscribe();
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'second', mustChangePassword: false });

    expect(tokenStore.token()).toBe('second');
  });

  it('refresh после ошибки должен отправлять новый запрос', () => {
    service.refresh().subscribe({ error: () => undefined });
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    service.refresh().subscribe();
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({ accessToken: 'second', mustChangePassword: false });

    expect(tokenStore.token()).toBe('second');
  });

  it('refresh при ошибке должен отдавать её обоим подписчикам и не класть токен', () => {
    const statuses: number[] = [];
    const onError = (error: HttpErrorResponse): void => {
      statuses.push(error.status);
    };

    service.refresh().subscribe({ error: onError });
    service.refresh().subscribe({ error: onError });
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(statuses).toEqual([401, 401]);
    expect(tokenStore.hasToken()).toBe(false);
  });

  it('restoreSession при успешном refresh должен отдавать true и класть токен', () => {
    const accessToken = makeToken({ role: 'BARBER', mustChangePassword: false });
    let result: boolean | undefined;

    service.restoreSession().subscribe((value) => (result = value));
    httpTestingController.expectOne(REFRESH_URL).flush({ accessToken, mustChangePassword: false });

    expect(result).toBe(true);
    expect(tokenStore.token()).toBe(accessToken);
  });

  it('restoreSession при 401 должен завершаться без ошибки и отдавать false', () => {
    let result: boolean | undefined;
    let completed = false;
    let failed = false;

    service.restoreSession().subscribe({
      next: (value) => (result = value),
      error: () => (failed = true),
      complete: () => (completed = true),
    });
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(result).toBe(false);
    expect(completed).toBe(true);
    expect(failed).toBe(false);
    expect(tokenStore.hasToken()).toBe(false);
  });

  it('restoreSession при ошибке сервера тоже должен завершаться без ошибки', () => {
    let result: boolean | undefined;
    let completed = false;

    service.restoreSession().subscribe({
      next: (value) => (result = value),
      complete: () => (completed = true),
    });
    httpTestingController
      .expectOne(REFRESH_URL)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(result).toBe(false);
    expect(completed).toBe(true);
  });

  describe('changePassword', () => {
    it('должен отправлять старый и новый пароль на change-password с withCredentials', () => {
      tokenStore.setToken(makeToken({ role: 'BARBER', mustChangePassword: true }));

      service.changePassword('<old>', '<new>').subscribe();

      const request = httpTestingController.expectOne(CHANGE_PASSWORD_URL);

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ oldPassword: '<old>', newPassword: '<new>' });
      expect(request.request.withCredentials).toBe(true);

      request.flush({ accessToken: 'token', mustChangePassword: false });
    });

    it('должен заменять токен на новый и снимать флаг смены пароля', () => {
      tokenStore.setToken(makeToken({ role: 'BARBER', mustChangePassword: true }));
      const newToken = makeToken({ role: 'BARBER', mustChangePassword: false });

      service.changePassword('<old>', '<new>').subscribe();
      httpTestingController
        .expectOne(CHANGE_PASSWORD_URL)
        .flush({ accessToken: newToken, mustChangePassword: false });

      expect(tokenStore.token()).toBe(newToken);
      expect(service.claims()?.mustChangePassword).toBe(false);
    });

    it('не должен менять токен при ошибке', () => {
      const oldToken = makeToken({ role: 'BARBER', mustChangePassword: true });
      tokenStore.setToken(oldToken);
      let status: number | undefined;

      service.changePassword('<old>', '<new>').subscribe({
        error: (error: HttpErrorResponse) => (status = error.status),
      });
      httpTestingController
        .expectOne(CHANGE_PASSWORD_URL)
        .flush({}, { status: 400, statusText: 'Bad Request' });

      expect(status).toBe(400);
      expect(tokenStore.token()).toBe(oldToken);
    });
  });
});
