import { createFeature, createReducer, on } from '@ngrx/store';
import { AuthActions } from './auth.actions';
import { initialAuth } from './auth.state';

export const authFeature = createFeature({
  name: 'auth',
  reducer: createReducer(
    initialAuth,
    on(AuthActions.loginStarted, () => ({ ...initialAuth, busy: true })),
    on(AuthActions.loginSucceeded, (_, { user, token }) => ({ ...initialAuth, user, token })),
    on(AuthActions.loginFailed, (_, { error }) => ({ ...initialAuth, error })),
    on(AuthActions.sessionCleared, () => initialAuth),
  ),
});
