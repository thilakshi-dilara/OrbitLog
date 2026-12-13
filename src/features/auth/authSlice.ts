import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthUser } from './types';

export type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

export interface AuthState {
  status: AuthStatus;
  /** Public profile only. Tokens stay in SecureStore. */
  user: AuthUser | null;
  /** One-off message for the Login screen, e.g. "Your session expired". */
  notice: string | null;
}

const initialState: AuthState = { status: 'restoring', user: null, notice: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<AuthUser>) {
      state.status = 'signedIn';
      state.user = action.payload;
      state.notice = null;
    },
    signedOut(state, action: PayloadAction<{ notice?: string } | undefined>) {
      state.status = 'signedOut';
      state.user = null;
      state.notice = action.payload?.notice ?? null;
    },
    noticeDismissed(state) {
      state.notice = null;
    },
  },
});

export const { signedIn, signedOut, noticeDismissed } = authSlice.actions;
export const authReducer = authSlice.reducer;
