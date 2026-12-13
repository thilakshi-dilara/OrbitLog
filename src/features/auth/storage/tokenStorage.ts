import * as SecureStore from 'expo-secure-store';

import { parseStoredUser, type AuthProvider, type AuthTokens, type AuthUser } from '../types';

/**
 * All session persistence lives here, in Expo SecureStore (Android Keystore / iOS Keychain).
 * Tokens are never written to AsyncStorage, Redux or logs.
 * The cached public profile lets the app open while offline.
 *
 * `orbitlog.session` records which provider the current session belongs to.
 * Sessions saved by earlier builds have tokens but no session record; they are
 * treated as DummyJSON sessions.
 */
const ACCESS_TOKEN_KEY = 'orbitlog.accessToken';
const REFRESH_TOKEN_KEY = 'orbitlog.refreshToken';
const PROFILE_KEY = 'orbitlog.profile';
const SESSION_KEY = 'orbitlog.session';

/** Local sessions expire after 30 days without opening the app. */
export const LOCAL_SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface SessionRecord {
  provider: AuthProvider;
  userId: string;
  /** ISO timestamp. Only used for local sessions (DummyJSON tokens carry their own expiry). */
  expiresAt?: string;
}

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export async function saveSession(tokens: AuthTokens, user: AuthUser): Promise<void> {
  await saveTokens(tokens);
  await saveProfile(user);
  await saveSessionRecord({ provider: 'dummyjson', userId: user.id });
}

/** Starts (or extends) a device-local session. No tokens are involved. */
export async function saveLocalSession(user: AuthUser, now = Date.now()): Promise<void> {
  await saveProfile(user);
  await saveSessionRecord({
    provider: 'local',
    userId: user.id,
    expiresAt: new Date(now + LOCAL_SESSION_DAYS * DAY_MS).toISOString(),
  });
}

async function saveSessionRecord(record: SessionRecord): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(record), options);
}

export async function saveProfile(user: AuthUser): Promise<void> {
  await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(user), options);
}

export async function saveTokens(tokens: AuthTokens): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken, options);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken, options);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY, options);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY, options);
}

/** The stored session, or null when there is none or it is corrupted. */
export async function getSessionRecord(): Promise<SessionRecord | null> {
  const raw = await SecureStore.getItemAsync(SESSION_KEY, options);
  if (!raw) {
    // Legacy DummyJSON session from an earlier build.
    return (await getAccessToken()) ? { provider: 'dummyjson', userId: '' } : null;
  }
  try {
    const value = JSON.parse(raw) as Partial<SessionRecord>;
    if ((value.provider !== 'local' && value.provider !== 'dummyjson') || typeof value.userId !== 'string') return null;
    return {
      provider: value.provider,
      userId: value.userId,
      expiresAt: typeof value.expiresAt === 'string' ? value.expiresAt : undefined,
    };
  } catch {
    return null;
  }
}

export async function getCachedProfile(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync(PROFILE_KEY, options);
  if (!raw) return null;
  try {
    return parseStoredUser(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Removes the current session only. Registered accounts and favourites are kept. */
export async function clearSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, options),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, options),
    SecureStore.deleteItemAsync(PROFILE_KEY, options),
    SecureStore.deleteItemAsync(SESSION_KEY, options),
  ]);
}
