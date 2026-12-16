import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { ToAppErrorMapper } from './to-app-error';
import { TokenStoreService } from '../auth/token-store.service';
import { NotificationService } from '../notifications/notification.service';
import { isApiRequest, isAuthRequest } from '../api/is-api-request';
import { Router } from '@angular/router';
import { UserRole } from '../models/enums';

const EMPLOYEE_ROLES: ReadonlySet<UserRole> = new Set(['BARBER', 'BRANCH_ADMIN', 'SUPER_ADMIN']);

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url)) {
    return next(request);
  }

  const errorMapper = inject(ToAppErrorMapper);
  const tokenStoreService = inject(TokenStoreService);
  const notificationService = inject(NotificationService);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      const appError = errorMapper.map(error);

      if (error.status === 403 && appError.error === 'PASSWORD_CHANGE_REQUIRED') {
        void router.navigateByUrl('/change-password');

        return throwError(() => appError);
      }

      if (error.status === 401) {
        if (!isAuthRequest(request.url) && tokenStoreService.hasToken()) {
          const role = tokenStoreService.claims()?.role;
          tokenStoreService.clearToken();
          notificationService.error('Сессия истекла, войдите снова');

          if (role && EMPLOYEE_ROLES.has(role)) {
            void router.navigateByUrl('/login');
          }
        }

        return throwError(() => appError);
      }

      if (error.status === 400 && appError.fieldErrors.length > 0) {
        return throwError(() => appError);
      }

      if (error.status === 429) {
        notificationService.error(
          appError.retryAfterSeconds !== undefined
            ? `Слишком много запросов. Повторите попытку через ${appError.retryAfterSeconds} сек.`
            : appError.message
        );

        return throwError(() => appError);
      }

      notificationService.error(appError.message);
      return throwError(() => appError);
    })
  );
};
