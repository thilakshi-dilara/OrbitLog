import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

export const NETWORK_ERROR_MESSAGE = "Can't reach the server. Check your connection and try again.";
export const TIMEOUT_ERROR_MESSAGE = 'The server took too long to respond. Check your connection and try again.';
export const SERVER_ERROR_MESSAGE = 'The server is having trouble right now. Please try again in a moment.';
export const TOO_MANY_REQUESTS_MESSAGE = 'Too many requests. Please wait a moment and try again.';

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
    if (error.status === 'PARSING_ERROR') {
      // A busy server or proxy often answers with an HTML error page instead of JSON.
      if (error.originalStatus === 429) return TOO_MANY_REQUESTS_MESSAGE;
      if (error.originalStatus >= 500) return SERVER_ERROR_MESSAGE;
      return 'The server sent an unexpected response. Please try again.';
    }
    if (typeof error.status === 'number') {
      if (error.status === 404) return 'This item could not be found. It may have been removed.';
      if (error.status === 429) return TOO_MANY_REQUESTS_MESSAGE;
      const data = error.data as { message?: unknown } | undefined;
      if (data && typeof data.message === 'string' && data.message.length > 0) return data.message;
      if (error.status >= 500) return SERVER_ERROR_MESSAGE;
    }
    return fallback;
  }
  return fallback;
}
