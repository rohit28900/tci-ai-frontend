import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { catchError, throwError } from 'rxjs';
import { AuthActions } from '../state/auth/auth.actions';
import { authFeature } from '../state/auth/auth.reducer';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/v1/')) return next(request);
  const store = inject(Store);
  const token = store.selectSignal(authFeature.selectToken)();
  if (!token || request.headers.has('Authorization')) return next(request);
  return next(request.clone({ setHeaders: { Authorization: 'Bearer ' + token } })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && store.selectSignal(authFeature.selectToken)() === token) {
        store.dispatch(AuthActions.sessionCleared());
      }
      return throwError(() => error);
    }),
  );
};
