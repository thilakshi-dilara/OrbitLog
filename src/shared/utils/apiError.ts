import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

export const NETWORK_ERROR_MESSAGE = "Can't reach the server. Check your connection and try again.";
export const TIMEOUT_ERROR_MESSAGE = 'The server took too long to respond. Check your connection and try again.';

export function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return typeof error === 'object' && error !== null && 'status' in error;
}

/** HTTP status of an RTK Query error, or null for network/parse failures and unknown errors. */
export function getHttpStatus(error: unknown): number | null {
  return isFetchBaseQueryError(error) && typeof error.status === 'number' ? error.status : null;
}

/** True when the request never got an HTTP response (offline, DNS failure, timeout). */
export function isNetworkError(error: unknown): boolean {
  return isFetchBaseQueryError(error) && (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR');
}

/** Converts any RTK Query / thrown error into a short message that is safe to show users. */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (isFetchBaseQueryError(error)) {
    if (error.status === 'FETCH_ERROR') return NETWORK_ERROR_MESSAGE;
    if (error.status === 'TIMEOUT_ERROR') return TIMEOUT_ERROR_MESSAGE;
    if (error.status === 'CUSTOM_ERROR') return error.error;
    if (error.status === 'PARSING_ERROR') return 'The server sent an unexpected response. Please try again later.';
    if (typeof error.status === 'number') {
      if (error.status === 404) return 'This item could not be found. It may have been removed.';
      if (error.status === 429) return 'Too many requests. Please wait a moment and try again.';
      const data = error.data as { message?: unknown } | undefined;
      if (data && typeof data.message === 'string' && data.message.length > 0) return data.message;
      if (error.status >= 500) return 'The server is having trouble right now. Please try again later.';
    }
    return fallback;
  }
  return fallback;
}
