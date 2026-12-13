import { createApi, fetchBaseQuery, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';

import * as tokenStorage from '../storage/tokenStorage';
import {
  toDummyJsonAuthUser,
  type AuthTokens,
  type AuthUser,
  type DummyJsonUser,
  type DummyJsonUserSearch,
  type LoginRequest,
  type LoginResponse,
} from '../types';

export const DUMMYJSON_BASE_URL = 'https://dummyjson.com';
/** Access-token lifetime requested from DummyJSON. Expired tokens are refreshed on launch. */
export const SESSION_MINUTES = 60;
/** Requests that take longer fail with TIMEOUT_ERROR instead of leaving a spinner forever. */
export const AUTH_TIMEOUT_MS = 12_000;

const storageError = (message: string): FetchBaseQueryError => ({ status: 'CUSTOM_ERROR', error: message });

/**
 * RTK Query endpoints for DummyJSON authentication (the public demo accounts).
 *
 * Tokens never enter Redux: `login` and `refreshSession` write them straight to
 * SecureStore inside `queryFn` and only return the public profile, and the bearer
 * header is read from SecureStore at request time and sent to DummyJSON only.
 */
export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({
    baseUrl: DUMMYJSON_BASE_URL,
    timeout: AUTH_TIMEOUT_MS,
    prepareHeaders: async (headers, { endpoint }) => {
      if (endpoint === 'getMe') {
        const token = await tokenStorage.getAccessToken();
        if (token) headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  endpoints: (build) => ({
    login: build.mutation<AuthUser, LoginRequest>({
      async queryFn(credentials, _api, _extra, baseQuery) {
        const result = await baseQuery({
          url: '/auth/login',
          method: 'POST',
          body: { ...credentials, expiresInMins: SESSION_MINUTES },
        });
        if (result.error) return { error: result.error };
        const data = result.data as LoginResponse;
        const user = toDummyJsonAuthUser(data);
        try {
          await tokenStorage.saveSession({ accessToken: data.accessToken, refreshToken: data.refreshToken }, user);
        } catch {
          return { error: storageError('Could not save your session securely on this device.') };
        }
        return { data: user };
      },
    }),
    getMe: build.query<AuthUser, void>({
      query: () => '/auth/me',
      transformResponse: (data: DummyJsonUser) => toDummyJsonAuthUser(data),
      keepUnusedDataFor: 0,
    }),
    /** Exchanges the stored refresh token for new tokens and stores them. */
    refreshSession: build.mutation<null, void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const refreshToken = await tokenStorage.getRefreshToken();
        if (!refreshToken) return { error: storageError('No refresh token stored.') };
        const result = await baseQuery({
          url: '/auth/refresh',
          method: 'POST',
          body: { refreshToken, expiresInMins: SESSION_MINUTES },
        });
        if (result.error) return { error: result.error };
        try {
          await tokenStorage.saveTokens(result.data as AuthTokens);
        } catch {
          return { error: storageError('Could not save your session securely on this device.') };
        }
        return { data: null };
      },
    }),
    /**
     * Looks up DummyJSON users by exact username or email. Used to keep local
     * usernames/emails from shadowing demo accounts, and to let demo users sign
     * in with their email (DummyJSON's login only accepts usernames).
     */
    findDummyJsonUser: build.query<DummyJsonUserSearch, { key: 'username' | 'email'; value: string }>({
      query: ({ key, value }) => ({
        url: '/users/filter',
        params: { key, value, select: 'username,email', limit: 1 },
      }),
      keepUnusedDataFor: 0,
    }),
  }),
});
