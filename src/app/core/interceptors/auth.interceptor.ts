// src/app/core/interceptors/auth.interceptor.ts
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject }        from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService }   from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth  = inject(AuthService);
  const token = auth.getToken();

  // Agrega el token si existe y no es una ruta pública de auth
  const isAuthRoute = req.url.includes('/auth/login') ||
                      req.url.includes('/auth/register') ||
                      req.url.includes('/auth/refresh');

  const authReq = token && !isAuthRoute
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // Token expirado → intentar refresh
      if (err.status === 401 && !isAuthRoute) {
        return auth.refreshToken().pipe(
          switchMap(() => {
            const newToken = auth.getToken();
            const retryReq = req.clone({
              setHeaders: { Authorization: `Bearer ${newToken}` },
            });
            return next(retryReq);
          }),
          catchError(refreshErr => throwError(() => refreshErr))
        );
      }
      return throwError(() => err);
    })
  );
};