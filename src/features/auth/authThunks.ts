import type { AppDispatch } from '../../store';
import { createAppThunk } from '../../store/createAppThunk';
import { getApiErrorMessage, getHttpStatus, isNetworkError } from '../../shared/utils/apiError';
import { spaceflightApi } from '../articles/api/spaceflightApi';
import { favouritesCleared } from '../favourites/favouritesSlice';
import { loadUserFavourites } from '../favourites/favouritesThunks';
import { authApi } from './api/authApi';
import { signedIn, signedOut } from './authSlice';
import { DEMO_ACCOUNT } from './demoAccount';
import * as localAccounts from './local/localAccounts';
import * as tokenStorage from './storage/tokenStorage';
import { userKey, type AuthUser } from './types';
import type { LoginFormValues, RegisterFormValues } from './validation';

export const SESSION_EXPIRED_NOTICE = 'Your session expired. Please sign in again.';
export const INVALID_CREDENTIALS = 'Incorrect username or password.';

/** 4xx from /auth/me or /auth/refresh means the token is invalid or expired. */
const isAuthRejection = (error: unknown) => {
  const status = getHttpStatus(error);
  return status !== null && status >= 400 && status < 500;
};

/** Drops all in-memory data that belonged to the previous account. */
function resetUserData(dispatch: AppDispatch) {
  dispatch(favouritesCleared());
  dispatch(authApi.util.resetApiState());
  dispatch(spaceflightApi.util.resetApiState());
}

/** Marks the user signed in and loads their own favourites. */
async function completeSignIn(dispatch: AppDispatch, user: AuthUser) {
  dispatch(signedIn(user));
  await dispatch(loadUserFavourites(userKey(user)));
}

/** DummyJSON's login only accepts usernames, so an email is resolved to a username first. */
async function resolveDummyJsonUsername(dispatch: AppDispatch, identifier: string): Promise<string | null> {
  if (!identifier.includes('@')) return identifier;
  const request = dispatch(
    authApi.endpoints.findDummyJsonUser.initiate({ key: 'email', value: identifier }, { subscribe: false }),
  );
  try {
    const result = await request.unwrap();
    return result.users[0]?.username ?? null;
  } catch (error) {
    if (getHttpStatus(error) === null) throw error; // network problem: let the caller report it
    return null;
  }
}

/**
 * Signs in with a device-local OrbitLog account when one matches the username or
 * email; otherwise with the DummyJSON demo service.
 */
export const signIn = createAppThunk<AuthUser, LoginFormValues, { rejectValue: string }>(
  'auth/signIn',
  async (credentials, { dispatch, rejectWithValue }) => {
    const identifier = credentials.username.trim();
    resetUserData(dispatch);

    let account: localAccounts.StoredAccount | null;
    try {
      account = await localAccounts.findAccount(identifier);
    } catch {
      return rejectWithValue('Could not read accounts stored on this device. Please try again.');
    }

    if (account) {
      const user = await localAccounts.verifyCredentials(account, credentials.password);
      if (!user) return rejectWithValue(INVALID_CREDENTIALS);
      try {
        await tokenStorage.saveLocalSession(user);
      } catch {
        return rejectWithValue('Could not save your session securely on this device.');
      }
      await completeSignIn(dispatch, user);
      return user;
    }

    let username: string | null;
    try {
      username = await resolveDummyJsonUsername(dispatch, identifier);
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, 'Could not sign in. Please try again.'));
    }
    if (!username) return rejectWithValue(INVALID_CREDENTIALS);

    const request = dispatch(authApi.endpoints.login.initiate({ username, password: credentials.password }));
    try {
      const user = await request.unwrap();
      await completeSignIn(dispatch, user);
      return user;
    } catch (error) {
      const status = getHttpStatus(error);
      if (status === 400 || status === 401) return rejectWithValue(INVALID_CREDENTIALS);
      return rejectWithValue(getApiErrorMessage(error, 'Could not sign in. Please try again.'));
    } finally {
      request.reset(); // drop the cached mutation result
    }
  },
);

export interface RegisterFieldError {
  field: 'username' | 'email' | null;
  message: string;
}

/** True if DummyJSON already has a user with this username/email. Network failures count as "not found". */
async function existsOnDummyJson(dispatch: AppDispatch, key: 'username' | 'email', value: string): Promise<boolean> {
  const request = dispatch(authApi.endpoints.findDummyJsonUser.initiate({ key, value }, { subscribe: false }));
  try {
    const result = await request.unwrap();
    return result.users.length > 0;
  } catch {
    return false;
  }
}

/**
 * Creates a device-local account. Usernames and emails must be unique among local
 * accounts and must not belong to a DummyJSON demo user (which would make that demo
 * account impossible to sign in to on this device).
 * Resolves to the new username; does not sign the user in.
 */
export const registerAccount = createAppThunk<string, RegisterFormValues, { rejectValue: RegisterFieldError }>(
  'auth/register',
  async (values, { dispatch, rejectWithValue }) => {
    const username = values.username.trim();
    const email = values.email.trim();

    if (username.toLowerCase() === DEMO_ACCOUNT.username) {
      return rejectWithValue({ field: 'username', message: localAccounts.USERNAME_TAKEN });
    }
    try {
      const local = await localAccounts.findConflicts(username, email);
      if (local.username) return rejectWithValue({ field: 'username', message: localAccounts.USERNAME_TAKEN });
      if (local.email) return rejectWithValue({ field: 'email', message: localAccounts.EMAIL_TAKEN });
    } catch {
      return rejectWithValue({ field: null, message: 'Could not read accounts stored on this device. Please try again.' });
    }

    const [remoteUsername, remoteEmail] = await Promise.all([
      existsOnDummyJson(dispatch, 'username', username),
      existsOnDummyJson(dispatch, 'email', email),
    ]);
    if (remoteUsername) return rejectWithValue({ field: 'username', message: localAccounts.USERNAME_TAKEN });
    if (remoteEmail) return rejectWithValue({ field: 'email', message: localAccounts.EMAIL_TAKEN });

    try {
      const result = await localAccounts.createAccount({ ...values, username, email });
      if (!result.ok) return rejectWithValue({ field: result.field, message: result.message });
      return result.user.username;
    } catch {
      return rejectWithValue({
        field: null,
        message: 'Could not save your account on this device. Please check your storage and try again.',
      });
    }
  },
);

async function restoreLocalSession(dispatch: AppDispatch, session: tokenStorage.SessionRecord) {
  const expired = !session.expiresAt || Date.parse(session.expiresAt) <= Date.now();
  const account = expired ? null : await localAccounts.getAccountById(session.userId).catch(() => null);
  if (!account) {
    await tokenStorage.clearSession().catch(() => undefined);
    dispatch(signedOut({ notice: SESSION_EXPIRED_NOTICE }));
    return;
  }
  const user = localAccounts.toLocalAuthUser(account);
  await tokenStorage.saveLocalSession(user).catch(() => undefined); // sliding expiry
  await completeSignIn(dispatch, user);
}

async function fetchCurrentUser(dispatch: AppDispatch): Promise<AuthUser> {
  return dispatch(authApi.endpoints.getMe.initiate(undefined, { subscribe: false, forceRefetch: true })).unwrap();
}

/**
 * DummyJSON session restore:
 * 1. Validate the token with /auth/me. If rejected, try /auth/refresh once.
 * 2. If the refresh is also rejected, clear the session and explain why.
 * 3. If the network is unavailable, keep the user signed in with the cached profile.
 */
async function restoreDummyJsonSession(dispatch: AppDispatch) {
  try {
    const user = await fetchCurrentUser(dispatch);
    await tokenStorage.saveProfile(user);
    await completeSignIn(dispatch, user);
    return;
  } catch (error) {
    if (!isAuthRejection(error)) {
      const cached = await tokenStorage.getCachedProfile().catch(() => null);
      if (cached) await completeSignIn(dispatch, cached);
      else dispatch(signedOut({ notice: getApiErrorMessage(error) }));
      return;
    }
  }

  // Access token rejected: try a single refresh.
  const refresh = dispatch(authApi.endpoints.refreshSession.initiate());
  try {
    await refresh.unwrap();
    const user = await fetchCurrentUser(dispatch);
    await tokenStorage.saveProfile(user);
    await completeSignIn(dispatch, user);
  } catch (error) {
    if (isNetworkError(error)) {
      // Network dropped during refresh: keep the session for next time.
      const cached = await tokenStorage.getCachedProfile().catch(() => null);
      if (cached) {
        await completeSignIn(dispatch, cached);
        return;
      }
    }
    await tokenStorage.clearSession().catch(() => undefined);
    dispatch(signedOut({ notice: SESSION_EXPIRED_NOTICE }));
  } finally {
    refresh.reset();
  }
}

/** Runs once on app launch. Never signs anyone in without a stored session. */
export const restoreSession = createAppThunk('auth/restoreSession', async (_, { dispatch }) => {
  const session = await tokenStorage.getSessionRecord().catch(() => null);
  if (!session) {
    await tokenStorage.clearSession().catch(() => undefined); // remove any corrupted leftovers
    dispatch(signedOut());
    return;
  }
  try {
    if (session.provider === 'local') await restoreLocalSession(dispatch, session);
    else await restoreDummyJsonSession(dispatch);
  } catch {
    // Unexpected storage failure: fail safe to the Login screen instead of an endless splash.
    dispatch(signedOut({ notice: 'We could not restore your session. Please sign in again.' }));
  }
});

/** Clears the session and all cached user data. Registered accounts and saved favourites stay on the device. */
export const signOut = createAppThunk('auth/signOut', async (_, { dispatch }) => {
  try {
    await tokenStorage.clearSession();
  } finally {
    dispatch(signedOut());
    resetUserData(dispatch);
  }
});
