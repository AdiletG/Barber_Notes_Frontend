import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TokenStoreService } from './token-store.service';
import { AuthTokenResponse } from '../models/auth-token-response';
import {
  catchError,
  defer,
  finalize,
  firstValueFrom,
  from,
  map,
  Observable,
  of,
  shareReplay,
  tap,
} from 'rxjs';
import { StaffLoginRequest } from '../models/staff-login-request';
import { environment } from '../../../environments/environment';
import { AUTH_PATHS } from '../api/auth-paths';
import { ChangePasswordRequest } from '../models/change-password-request';

const AUTH_REFRESH_LOCK = 'barber-notes-auth-refresh';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly tokenStore = inject(TokenStoreService);

  readonly claims = this.tokenStore.claims;

  private refreshInFlight: Observable<AuthTokenResponse> | null = null;

  login(phoneNumber: string, password: string): Observable<AuthTokenResponse> {
    const loginRequest: StaffLoginRequest = {
      phoneNumber,
      password,
    };

    return this.http
      .post<AuthTokenResponse>(environment.apiUrl + AUTH_PATHS.staffLogin, loginRequest)
      .pipe(tap((response) => this.tokenStore.setToken(response.accessToken)));
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(environment.apiUrl + AUTH_PATHS.logout, null)
      .pipe(finalize(() => this.tokenStore.clearToken()));
  }

  refresh(): Observable<AuthTokenResponse> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    this.refreshInFlight = this.refreshWithLock().pipe(
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1)
    );

    return this.refreshInFlight;
  }

  private refreshWithLock(): Observable<AuthTokenResponse> {
    return defer(() => {
      if (typeof navigator === 'undefined' || !navigator.locks) {
        return this.performRefresh();
      }

      return from(
        navigator.locks.request(AUTH_REFRESH_LOCK, () => firstValueFrom(this.performRefresh()))
      );
    });
  }

  private performRefresh(): Observable<AuthTokenResponse> {
    return this.http
      .post<AuthTokenResponse>(environment.apiUrl + AUTH_PATHS.refresh, null)
      .pipe(tap((response) => this.tokenStore.setToken(response.accessToken)));
  }

  restoreSession(): Observable<boolean> {
    return this.refresh().pipe(
      map(() => true),
      catchError(() => of(false))
    );
  }

  changePassword(oldPassword: string, newPassword: string): Observable<AuthTokenResponse> {
    const request: ChangePasswordRequest = {
      oldPassword,
      newPassword,
    };

    return this.http
      .post<AuthTokenResponse>(environment.apiUrl + AUTH_PATHS.changePassword, request)
      .pipe(tap((response) => this.tokenStore.setToken(response.accessToken)));
  }
}
