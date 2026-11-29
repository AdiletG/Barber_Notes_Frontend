import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { environment } from '../../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { AuthService } from './auth.service';
import { TokenStoreService } from './token-store.service';

const LOGIN_URL = `${environment.apiUrl}/api/v1/auth/staff-login`;
const LOGOUT_URL = `${environment.apiUrl}/api/v1/auth/logout`;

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
});
