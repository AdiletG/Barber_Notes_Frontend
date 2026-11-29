import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { TokenStoreService } from './token-store.service';
import { AuthTokenResponse } from '../models/auth-token-response';
import { finalize, Observable, tap } from 'rxjs';
import { StaffLoginRequest } from '../models/staff-login-request';
import { environment } from '../../../environments/environment';
import { AUTH_PATHS } from '../api/auth-paths';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  readonly http: HttpClient = inject(HttpClient);

  readonly tokenStore = inject(TokenStoreService);

  readonly claims = this.tokenStore.claims;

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
}
