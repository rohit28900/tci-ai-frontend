import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { authFeature } from '../state/auth/auth.reducer';

export const authGuard: CanActivateFn = () =>
  inject(Store).selectSignal(authFeature.selectUser)() ? true : inject(Router).createUrlTree(['/login']);

export const adminGuard: CanActivateFn = () => {
  const user = inject(Store).selectSignal(authFeature.selectUser)();
  return user?.is_admin ? true : inject(Router).createUrlTree([user ? '/workspace' : '/login']);
};
