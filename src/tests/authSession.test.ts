import * as SecureStore from 'expo-secure-store';

import { restoreSession, SESSION_EXPIRED_NOTICE, signIn, signOut } from '../features/auth/authThunks';
import { createAppStore } from '../store';

const secureStore = (SecureStore as unknown as { __store: Map<string, string> }).__store;

const emily = {
  id: 1,
  username: 'emilys',
  firstName: 'Emily',
  lastName: 'Johnson',
  email: 'emily.johnson@x.dummyjson.com',
  image: 'https://dummyjson.com/icon/emilys/128',
};

type Reply = { status: number; body: unknown } | 'network-error';

/** Mocks `fetch` with a queue of replies and records each request path and auth header. */
function mockFetch(replies: Reply[]) {
  const calls: { path: string; authorization: string | null }[] = [];
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const request = input as Request;
    calls.push({ path: new URL(request.url).pathname, authorization: request.headers.get('Authorization') });
    const reply = replies.shift();
    if (!reply) throw new Error(`Unexpected request to ${request.url}`);
    if (reply === 'network-error') throw new TypeError('Network request failed');
    return new Response(JSON.stringify(reply.body), {
      status: reply.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  return calls;
}

function seedSession() {
  secureStore.set('orbitlog.accessToken', 'old-access');
  secureStore.set('orbitlog.refreshToken', 'old-refresh');
  secureStore.set('orbitlog.profile', JSON.stringify(emily));
}

beforeEach(() => {
  secureStore.clear();
});

// Let Redux's batched-notify timer fire before Jest tears the environment down.
afterEach(() => new Promise((resolve) => setTimeout(resolve, 50)));

describe('signIn', () => {
  it('stores tokens in SecureStore only and puts the public profile in Redux', async () => {
    mockFetch([{ status: 200, body: { ...emily, accessToken: 'acc-123', refreshToken: 'ref-456' } }]);
    const store = createAppStore();

    await store.dispatch(signIn({ username: ' emilys ', password: 'emilyspass' }));

    const state = store.getState();
    expect(state.auth.status).toBe('signedIn');
    expect(state.auth.user?.firstName).toBe('Emily');
    expect(secureStore.get('orbitlog.accessToken')).toBe('acc-123');
    expect(secureStore.get('orbitlog.refreshToken')).toBe('ref-456');
    const serialized = JSON.stringify(state);
    expect(serialized).not.toContain('acc-123');
    expect(serialized).not.toContain('ref-456');
    expect(serialized).not.toContain('emilyspass');
  });

  it('shows a readable error for wrong credentials and stores nothing', async () => {
    mockFetch([{ status: 400, body: { message: 'Invalid credentials' } }]);
    const store = createAppStore();

    const result = await store.dispatch(signIn({ username: 'emilys', password: 'nope' }));

    expect(result.payload).toBe('Incorrect username or password.');
    expect(store.getState().auth.status).not.toBe('signedIn');
    expect(secureStore.size).toBe(0);
  });
});

describe('restoreSession', () => {
  it('signs out without a network call when no token is stored', async () => {
    const calls = mockFetch([]);
    const store = createAppStore();

    await store.dispatch(restoreSession());

    expect(store.getState().auth.status).toBe('signedOut');
    expect(calls).toHaveLength(0);
  });

  it('restores a valid session using the stored bearer token', async () => {
    seedSession();
    const calls = mockFetch([{ status: 200, body: emily }]);
    const store = createAppStore();

    await store.dispatch(restoreSession());

    expect(store.getState().auth).toMatchObject({ status: 'signedIn', user: { username: 'emilys' } });
    expect(calls[0]).toEqual({ path: '/auth/me', authorization: 'Bearer old-access' });
  });

  it('refreshes an expired access token once and keeps the user signed in', async () => {
    seedSession();
    const calls = mockFetch([
      { status: 401, body: { message: 'Token Expired!' } },
      { status: 200, body: { accessToken: 'new-access', refreshToken: 'new-refresh' } },
      { status: 200, body: emily },
    ]);
    const store = createAppStore();

    await store.dispatch(restoreSession());

    expect(store.getState().auth.status).toBe('signedIn');
    expect(calls.map((call) => call.path)).toEqual(['/auth/me', '/auth/refresh', '/auth/me']);
    expect(calls[2].authorization).toBe('Bearer new-access');
    expect(secureStore.get('orbitlog.accessToken')).toBe('new-access');
  });

  it('clears an invalid session and explains why when refresh is rejected', async () => {
    seedSession();
    mockFetch([
      { status: 401, body: { message: 'Invalid/expired Token!' } },
      { status: 403, body: { message: 'Invalid refresh token' } },
    ]);
    const store = createAppStore();

    await store.dispatch(restoreSession());

    expect(store.getState().auth).toMatchObject({ status: 'signedOut', notice: SESSION_EXPIRED_NOTICE });
    expect(secureStore.size).toBe(0);
  });

  it('stays signed in with the cached profile when the device is offline', async () => {
    seedSession();
    mockFetch(['network-error']);
    const store = createAppStore();

    await store.dispatch(restoreSession());

    expect(store.getState().auth).toMatchObject({ status: 'signedIn', user: { firstName: 'Emily' } });
    expect(secureStore.get('orbitlog.accessToken')).toBe('old-access');
  });
});

describe('signOut', () => {
  it('deletes every SecureStore entry and resets auth state', async () => {
    seedSession();
    mockFetch([{ status: 200, body: emily }]);
    const store = createAppStore();
    await store.dispatch(restoreSession());

    await store.dispatch(signOut());

    expect(store.getState().auth).toMatchObject({ status: 'signedOut', user: null });
    expect(secureStore.size).toBe(0);
  });
});
