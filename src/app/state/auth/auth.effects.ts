import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { tap } from 'rxjs';
import { AuthActions } from './auth.actions';

@Injectable()
export class AuthEffects {
  private readonly actions = inject(Actions);
  private readonly router = inject(Router);

  readonly signedIn = createEffect(() => this.actions.pipe(
    ofType(AuthActions.loginSucceeded),
    tap(({ user }) => { void this.router.navigateByUrl(user.is_admin ? '/admin/overview' : '/workspace'); }),
  ), { dispatch: false });

  readonly signedOut = createEffect(() => this.actions.pipe(
    ofType(AuthActions.sessionCleared),
    tap(() => { void this.router.navigateByUrl('/login'); }),
  ), { dispatch: false });
}
