import { User } from '../../models/api';

export interface AuthState {
  user: User | null;
  token: string | null;
  busy: boolean;
  error: string | null;
}

export const initialAuth: AuthState = { user: null, token: null, busy: false, error: null };
