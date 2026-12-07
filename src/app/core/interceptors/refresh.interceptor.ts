import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { isApiRequest, isAuthRequest } from '../api/is-api-request';
import { AuthService } from '../auth/auth.service';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiRequest(req.url)) {
    return next(req);
  }

  if (isAuthRequest(req.url)) {
    return next(req);
  }

  if (!req.headers.has('Authorization')) {
    return next(req);
  }

  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      return authService.refresh().pipe(
        catchError(() => throwError(() => error)),

        switchMap((response) => {
          const retryRequest = req.clone({
            setHeaders: {
              Authorization: `Bearer ${response.accessToken}`,
            },
          });

          return next(retryRequest);
        })
      );
    })
  );
};
