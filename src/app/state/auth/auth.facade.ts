import { Injectable, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { firstValueFrom, map, switchMap } from 'rxjs';
import { Api } from '../../core/api';
import { apiMessage } from '../../core/errors';
import { Credentials } from '../../models/api';
import { AuthActions } from './auth.actions';
import { authFeature } from './auth.reducer';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly store = inject(Store);
  private readonly api = inject(Api);
  readonly state = this.store.selectSignal(authFeature.selectAuthState);

  async login(credentials: Credentials): Promise<void> {
    if (this.state().busy) return;
    this.store.dispatch(AuthActions.loginStarted());
    try {
      const result = await firstValueFrom(this.api.login(credentials).pipe(switchMap(
        session => this.api.me(session.access_token).pipe(map(user => ({ session, user }))),
      )));
      this.store.dispatch(AuthActions.loginSucceeded({ user: result.user, token: result.session.access_token }));
    } catch (error) {
      this.store.dispatch(AuthActions.loginFailed({ error: apiMessage(error) }));
    }
  }

  async logout(): Promise<void> {
    try { await firstValueFrom(this.api.logout()); }
    catch { /* Clear the local session even if the server is unreachable. */ }
    finally {
      this.store.dispatch(AuthActions.sessionCleared());
    }
  }
}
