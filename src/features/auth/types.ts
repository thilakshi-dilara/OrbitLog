/**
 * Where an account lives:
 * - `dummyjson`: the public DummyJSON demo users (server-side auth with JWTs).
 * - `local`: accounts registered in OrbitLog, stored only on this device.
 */
export type AuthProvider = 'dummyjson' | 'local';

/** Public profile data kept in Redux. Never contains tokens or passwords. */
export interface AuthUser {
  /** Provider-specific id, always a string so DummyJSON and local ids never collide once combined with `provider`. */
  id: string;
  provider: AuthProvider;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  image?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** DummyJSON user profile as returned by `/auth/login` and `/auth/me`. */
export interface DummyJsonUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  image?: string;
}

/** DummyJSON `POST /auth/login` response. */
export type LoginResponse = DummyJsonUser & AuthTokens;

export interface LoginRequest {
  username: string;
  password: string;
}

/** DummyJSON `GET /users/filter` response (only the fields OrbitLog selects). */
export interface DummyJsonUserSearch {
  users: { id: number; username?: string; email?: string }[];
  total: number;
}

/** Stable key used to separate per-user data (favourites, photos). Safe for SecureStore/AsyncStorage keys and file names. */
export function userKey(user: Pick<AuthUser, 'id' | 'provider'>): string {
  return `${user.provider}-${user.id}`.replace(/[^A-Za-z0-9._-]/g, '_');
}

export function toDummyJsonAuthUser(data: DummyJsonUser): AuthUser {
  return {
    id: String(data.id),
    provider: 'dummyjson',
    username: data.username,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    image: data.image,
  };
}

/**
 * Validates a profile read back from storage. Older OrbitLog builds stored the raw
 * DummyJSON profile (numeric id, no provider), so that shape is upgraded here.
 * Returns null for anything corrupted.
 */
export function parseStoredUser(value: unknown): AuthUser | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const id = typeof record.id === 'number' || typeof record.id === 'string' ? String(record.id) : null;
  const provider: AuthProvider | null =
    record.provider === undefined || record.provider === 'dummyjson'
      ? 'dummyjson'
      : record.provider === 'local'
        ? 'local'
        : null;
  const strings = ['username', 'firstName', 'lastName', 'email'] as const;
  if (!id || !provider || strings.some((key) => typeof record[key] !== 'string')) return null;
  return {
    id,
    provider,
    username: record.username as string,
    firstName: record.firstName as string,
    lastName: record.lastName as string,
    email: record.email as string,
    image: typeof record.image === 'string' ? record.image : undefined,
  };
}

export function fullName(user: Pick<AuthUser, 'firstName' | 'lastName'>): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

export function initials(user: Pick<AuthUser, 'firstName' | 'lastName' | 'username'>): string {
  const letters = `${user.firstName.trim()[0] ?? ''}${user.lastName.trim()[0] ?? ''}`;
  return (letters || user.username.slice(0, 2)).toUpperCase();
}
