import { restoreSession, registerAccount, signIn, signOut, SESSION_EXPIRED_NOTICE } from '../features/auth/authThunks';
import { EMAIL_TAKEN, USERNAME_TAKEN } from '../features/auth/local/localAccounts';
import { hashPassword, PBKDF2_ITERATIONS, verifyPassword } from '../features/auth/local/passwordHashing';
import type { RegisterFormValues } from '../features/auth/validation';
import { createAppStore } from '../store';
import { dumpDeviceStorage, flushTimers, noDummyJsonUser, resetDeviceStorage, routeFetch, secureStore } from './testUtils';

const ada: RegisterFormValues = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  username: 'ada_orbit',
  email: 'ada@example.com',
  password: 'Starlight2026',
  confirmPassword: 'Starlight2026',
};

/** DummyJSON lookups find nobody, so registration goes ahead. */
function offlineDummyJsonAllowed() {
  return routeFetch({ 'GET https://dummyjson.com/users/filter': noDummyJsonUser });
}

async function register(values: RegisterFormValues = ada) {
  const store = createAppStore();
  const result = await store.dispatch(registerAccount(values));
  return { store, result };
}

beforeEach(resetDeviceStorage);
afterEach(flushTimers);

describe('password hashing', () => {
  it('uses a random salt and verifies only the right password', async () => {
    const first = await hashPassword('Starlight2026', 1000);
    const second = await hashPassword('Starlight2026', 1000);
    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe(second.hash);
    expect(first.hash).not.toContain('Starlight2026');
    await expect(verifyPassword('Starlight2026', first)).resolves.toBe(true);
    await expect(verifyPassword('starlight2026', first)).resolves.toBe(false);
  });

  it('rejects corrupted hash records instead of throwing', async () => {
    const good = await hashPassword('Starlight2026', 1000);
    await expect(verifyPassword('Starlight2026', { ...good, salt: 'zz' })).resolves.toBe(false);
    await expect(verifyPassword('Starlight2026', { ...good, iterations: 0 })).resolves.toBe(false);
  });
});

describe('registration', () => {
  it('creates a persistent account without storing the plaintext password', async () => {
    offlineDummyJsonAllowed();
    const { store, result } = await register();

    expect(result.payload).toBe('ada_orbit');
    // Registering does not sign the user in: they go back to Login first.
    expect(store.getState().auth.status).not.toBe('signedIn');
    const everything = await dumpDeviceStorage();
    expect(everything).toContain('ada_orbit');
    expect(everything).not.toContain('Starlight2026');
    expect(JSON.stringify(store.getState())).not.toContain('Starlight2026');
  });

  it('rejects a duplicate username or email (case-insensitive)', async () => {
    offlineDummyJsonAllowed();
    await register();

    const sameUsername = await register({ ...ada, username: 'ADA_ORBIT', email: 'other@example.com' });
    expect(sameUsername.result.payload).toEqual({ field: 'username', message: USERNAME_TAKEN });

    const sameEmail = await register({ ...ada, username: 'someone_else', email: 'ADA@example.com' });
    expect(sameEmail.result.payload).toEqual({ field: 'email', message: EMAIL_TAKEN });
  });

  it('refuses usernames that belong to a DummyJSON demo user', async () => {
    routeFetch({
      'key=username': () => ({ status: 200, body: { users: [{ id: 5, username: 'michaelw' }], total: 1 } }),
      'key=email': noDummyJsonUser,
    });
    const { result } = await register({ ...ada, username: 'michaelw' });
    expect(result.payload).toEqual({ field: 'username', message: USERNAME_TAKEN });

    const demo = await register({ ...ada, username: 'Emilys' });
    expect(demo.result.payload).toEqual({ field: 'username', message: USERNAME_TAKEN });
  });

  it('still registers when the DummyJSON uniqueness check is offline', async () => {
    routeFetch({ 'https://dummyjson.com/users/filter': () => 'network-error' });
    const { result } = await register();
    expect(result.payload).toBe('ada_orbit');
  });
});

describe('local sign-in', () => {
  it('signs in with the new username or email and never calls DummyJSON login', async () => {
    const requests = offlineDummyJsonAllowed();
    await register();

    const store = createAppStore();
    await store.dispatch(signIn({ username: 'ada_orbit', password: 'Starlight2026' }));
    expect(store.getState().auth).toMatchObject({
      status: 'signedIn',
      user: { provider: 'local', username: 'ada_orbit', firstName: 'Ada', email: 'ada@example.com' },
    });

    const byEmail = createAppStore();
    await byEmail.dispatch(signIn({ username: '  ADA@example.com ', password: 'Starlight2026' }));
    expect(byEmail.getState().auth.user?.username).toBe('ada_orbit');
    expect(requests.some((request) => request.url.pathname === '/auth/login')).toBe(false);
  });

  it('shows a friendly error for a wrong password', async () => {
    offlineDummyJsonAllowed();
    await register();
    const store = createAppStore();

    const result = await store.dispatch(signIn({ username: 'ada_orbit', password: 'WrongPass1' }));

    expect(result.payload).toBe('Incorrect username or password.');
    expect(store.getState().auth.status).not.toBe('signedIn');
  });

  it('upgrades a hash made with older settings after a correct sign-in', async () => {
    offlineDummyJsonAllowed();
    await register();
    const accountKey = [...secureStore.keys()].find(
      (key) => key.startsWith('orbitlog.accounts.') && key !== 'orbitlog.accounts.index',
    );
    if (!accountKey) throw new Error('account not stored');
    const stored = JSON.parse(secureStore.get(accountKey) ?? '{}');
    // Simulate an account created when the app used a different iteration count.
    const legacy = { ...stored, password: await hashPassword('Starlight2026', 50) };
    secureStore.set(accountKey, JSON.stringify(legacy));

    const store = createAppStore();
    await store.dispatch(signIn({ username: 'ada_orbit', password: 'Starlight2026' }));

    expect(store.getState().auth.status).toBe('signedIn');
    const upgraded = JSON.parse(secureStore.get(accountKey) ?? '{}');
    expect(upgraded.password.iterations).toBe(PBKDF2_ITERATIONS);
    expect(upgraded.password.salt).not.toBe(legacy.password.salt);
    await expect(verifyPassword('Starlight2026', upgraded.password)).resolves.toBe(true);
  });

  it('restores the local session after an app restart, with no network needed', async () => {
    offlineDummyJsonAllowed();
    await register();
    await createAppStore().dispatch(signIn({ username: 'ada_orbit', password: 'Starlight2026' }));

    const requests = routeFetch({}); // any request would throw
    const relaunched = createAppStore();
    await relaunched.dispatch(restoreSession());

    expect(relaunched.getState().auth).toMatchObject({ status: 'signedIn', user: { username: 'ada_orbit' } });
    expect(requests).toHaveLength(0);
  });

  it('returns to Login with a notice when the local session has expired', async () => {
    offlineDummyJsonAllowed();
    await register();
    await createAppStore().dispatch(signIn({ username: 'ada_orbit', password: 'Starlight2026' }));
    const session = JSON.parse(secureStore.get('orbitlog.session') ?? '{}');
    secureStore.set('orbitlog.session', JSON.stringify({ ...session, expiresAt: '2020-01-01T00:00:00Z' }));

    const relaunched = createAppStore();
    await relaunched.dispatch(restoreSession());

    expect(relaunched.getState().auth).toMatchObject({ status: 'signedOut', notice: SESSION_EXPIRED_NOTICE });
    expect(secureStore.has('orbitlog.session')).toBe(false);
  });

  it('keeps registered accounts after logout so the user can sign in again', async () => {
    offlineDummyJsonAllowed();
    await register();
    const store = createAppStore();
    await store.dispatch(signIn({ username: 'ada_orbit', password: 'Starlight2026' }));

    await store.dispatch(signOut());
    expect(store.getState().auth).toMatchObject({ status: 'signedOut', user: null });
    expect(secureStore.has('orbitlog.session')).toBe(false);

    const relaunched = createAppStore();
    await relaunched.dispatch(restoreSession());
    expect(relaunched.getState().auth.status).toBe('signedOut'); // no automatic sign-in after logout

    await relaunched.dispatch(signIn({ username: 'ada_orbit', password: 'Starlight2026' }));
    expect(relaunched.getState().auth.status).toBe('signedIn');
  });
});

describe('corrupted storage', () => {
  it('falls back to Login instead of an endless splash when the session record is corrupted', async () => {
    secureStore.set('orbitlog.session', '{not json');
    const store = createAppStore();

    await store.dispatch(restoreSession());

    expect(store.getState().auth.status).toBe('signedOut');
  });
});
