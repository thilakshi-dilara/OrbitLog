import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import type { AuthUser } from '../types';
import { hashPassword, needsRehash, verifyPassword, type PasswordHash } from './passwordHashing';

/**
 * Device-local OrbitLog accounts.
 *
 * DummyJSON only simulates sign-up (new users are never saved), so OrbitLog keeps
 * registered accounts on the device instead:
 * - each account is one SecureStore entry (Android Keystore / iOS Keychain),
 * - the password is stored only as a salted PBKDF2 hash, never in plaintext,
 * - a small index (id, lowercase username and email) makes uniqueness checks cheap.
 *
 * Accounts survive sign-out and app restarts, but not uninstalling the app, and
 * they exist only on the device where they were created.
 */
const INDEX_KEY = 'orbitlog.accounts.index';
const accountKey = (id: string) => `orbitlog.accounts.${id}`;

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

interface AccountIndexEntry {
  id: string;
  username: string; // lowercase
  email: string; // lowercase
}

export interface StoredAccount {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
  password: PasswordHash;
}

export interface NewAccount {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}

export type CreateAccountResult =
  | { ok: true; user: AuthUser }
  | { ok: false; field: 'username' | 'email'; message: string };

export const USERNAME_TAKEN = 'That username is already taken. Try another one.';
export const EMAIL_TAKEN = 'An account with this email already exists. Sign in instead.';

const normalize = (value: string) => value.trim().toLowerCase();

async function readIndex(): Promise<AccountIndexEntry[]> {
  const raw = await SecureStore.getItemAsync(INDEX_KEY, options);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is AccountIndexEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof entry.id === 'string' &&
        typeof entry.username === 'string' &&
        typeof entry.email === 'string',
    );
  } catch {
    return [];
  }
}

async function writeIndex(index: AccountIndexEntry[]): Promise<void> {
  await SecureStore.setItemAsync(INDEX_KEY, JSON.stringify(index), options);
}

function parseAccount(raw: string | null): StoredAccount | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredAccount>;
    const p = value.password;
    if (
      typeof value.id !== 'string' ||
      typeof value.username !== 'string' ||
      typeof value.email !== 'string' ||
      typeof value.firstName !== 'string' ||
      typeof value.lastName !== 'string' ||
      !p ||
      typeof p.salt !== 'string' ||
      typeof p.hash !== 'string' ||
      typeof p.iterations !== 'number'
    ) {
      return null;
    }
    return value as StoredAccount;
  } catch {
    return null;
  }
}

export function toLocalAuthUser(account: StoredAccount): AuthUser {
  return {
    id: account.id,
    provider: 'local',
    username: account.username,
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
  };
}

export async function getAccountById(id: string): Promise<StoredAccount | null> {
  return parseAccount(await SecureStore.getItemAsync(accountKey(id), options));
}

/** Finds a local account by username or email (case-insensitive). */
export async function findAccount(identifier: string): Promise<StoredAccount | null> {
  const needle = normalize(identifier);
  if (!needle) return null;
  const entry = (await readIndex()).find((item) => item.username === needle || item.email === needle);
  return entry ? getAccountById(entry.id) : null;
}

/** Which local fields are already in use. */
export async function findConflicts(username: string, email: string): Promise<{ username: boolean; email: boolean }> {
  const index = await readIndex();
  return {
    username: index.some((item) => item.username === normalize(username)),
    email: index.some((item) => item.email === normalize(email)),
  };
}

export async function createAccount(input: NewAccount): Promise<CreateAccountResult> {
  const conflicts = await findConflicts(input.username, input.email);
  if (conflicts.username) return { ok: false, field: 'username', message: USERNAME_TAKEN };
  if (conflicts.email) return { ok: false, field: 'email', message: EMAIL_TAKEN };

  const account: StoredAccount = {
    id: Crypto.randomUUID(),
    username: input.username.trim(),
    email: input.email.trim(),
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    createdAt: new Date().toISOString(),
    password: await hashPassword(input.password),
  };

  // Write the account first, then the index. If the index write fails, remove the
  // orphaned account so a failed registration never half-exists.
  await SecureStore.setItemAsync(accountKey(account.id), JSON.stringify(account), options);
  try {
    const index = await readIndex();
    index.push({ id: account.id, username: normalize(account.username), email: normalize(account.email) });
    await writeIndex(index);
  } catch (error) {
    await SecureStore.deleteItemAsync(accountKey(account.id), options).catch(() => undefined);
    throw error;
  }
  return { ok: true, user: toLocalAuthUser(account) };
}

/** Returns the public profile when the password matches, otherwise null. */
export async function verifyCredentials(account: StoredAccount, password: string): Promise<AuthUser | null> {
  if (!(await verifyPassword(password, account.password))) return null;
  if (needsRehash(account.password)) {
    // Move accounts created with older hashing settings onto the current ones.
    // Best effort: a failed upgrade must not block a correct sign-in.
    try {
      const upgraded: StoredAccount = { ...account, password: await hashPassword(password) };
      await SecureStore.setItemAsync(accountKey(account.id), JSON.stringify(upgraded), options);
    } catch {
      // keep the existing (still valid) hash
    }
  }
  return toLocalAuthUser(account);
}
