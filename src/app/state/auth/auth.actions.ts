import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { User } from '../../models/api';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    'Login started': emptyProps(),
    'Login succeeded': props<{ token: string; user: User }>(),
    'Login failed': props<{ error: string }>(),
    'Session cleared': emptyProps(),
  },
});
