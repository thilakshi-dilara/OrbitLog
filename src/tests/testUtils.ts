import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

import type { Article } from '../features/articles/types';

export const secureStore = (SecureStore as unknown as { __store: Map<string, string> }).__store;
export const storedFiles = (FileSystem as unknown as { __files: Set<string> }).__files;

export interface RecordedRequest {
  url: URL;
  method: string;
  authorization: string | null;
  body: unknown;
}

type Handler = (
  request: RecordedRequest,
) => { status: number; body: unknown } | { status: number; html: string } | 'network-error';

/**
 * Mocks `fetch` with a router: the first handler whose key is contained in
 * `${method} ${url}` answers. Unmatched requests fail the test loudly.
 */
export function routeFetch(routes: Record<string, Handler>) {
  const requests: RecordedRequest[] = [];
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const request = input as Request;
    const text = await request.clone().text();
    const recorded: RecordedRequest = {
      url: new URL(request.url),
      method: request.method,
      authorization: request.headers.get('Authorization'),
      body: text ? JSON.parse(text) : undefined,
    };
    requests.push(recorded);
    const key = `${request.method} ${request.url}`;
    const match = Object.keys(routes).find((route) => key.includes(route));
    if (!match) throw new Error(`Unexpected request: ${key}`);
    const reply = routes[match](recorded);
    if (reply === 'network-error') throw new TypeError('Network request failed');
    if ('html' in reply) {
      return new Response(reply.html, { status: reply.status, headers: { 'Content-Type': 'text/html' } });
    }
    return new Response(JSON.stringify(reply.body), {
      status: reply.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  return requests;
}

/** DummyJSON `/users/filter` replying "no such user". */
export const noDummyJsonUser = () => ({ status: 200, body: { users: [], total: 0, skip: 0, limit: 1 } });

export async function resetDeviceStorage() {
  secureStore.clear();
  await AsyncStorage.clear();
}

/** Everything persisted on the "device", for plaintext-leak assertions. */
export async function dumpDeviceStorage(): Promise<string> {
  const keys = await AsyncStorage.getAllKeys();
  const asyncEntries = await AsyncStorage.multiGet(keys);
  return JSON.stringify({ secure: [...secureStore.entries()], async: asyncEntries });
}

export function makeArticle(id: number, overrides: Partial<Article> = {}): Article {
  return {
    id,
    title: `Article ${id}`,
    authors: [{ name: 'Mission Writer', socials: null }],
    url: `https://example.com/articles/${id}`,
    image_url: `https://example.com/images/${id}.jpg`,
    news_site: 'NASA',
    summary: `Summary for article ${id}.`,
    published_at: '2026-12-12T10:00:00Z',
    updated_at: '2026-12-12T10:30:00Z',
    featured: false,
    launches: [],
    events: [],
    ...overrides,
  };
}

/** Lets Redux's batched-notify timer fire before Jest tears the environment down. */
export const flushTimers = () => new Promise((resolve) => setTimeout(resolve, 50));
