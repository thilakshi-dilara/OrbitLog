import {
  flattenPages,
  isTransientServerError,
  NEWS_MAX_RETRIES,
  normalizeArticle,
  PAGE_SIZE,
  spaceflightApi,
  toArticleParams,
} from '../features/articles/api/spaceflightApi';
import { loadLatestArticles, saveLatestArticles } from '../features/articles/storage/articleCache';
import type { ArticleListResponse } from '../features/articles/types';
import { signIn } from '../features/auth/authThunks';
import {
  getApiErrorMessage,
  NETWORK_ERROR_MESSAGE,
  SERVER_ERROR_MESSAGE,
  TOO_MANY_REQUESTS_MESSAGE,
} from '../shared/utils/apiError';
import { decodeHtmlEntities } from '../shared/utils/text';
import { createAppStore } from '../store';
import { flushTimers, makeArticle, resetDeviceStorage, routeFetch } from './testUtils';

const page = (ids: number[], next: string | null): ArticleListResponse => ({
  count: 40,
  next,
  previous: null,
  results: ids.map((id) => makeArticle(id)),
});

beforeEach(resetDeviceStorage);
let stores: ReturnType<typeof createAppStore>[] = [];
function newStore() {
  const store = createAppStore();
  stores.push(store);
  return store;
}

afterEach(async () => {
  // Drop cached queries so no cache-expiry timer outlives the test.
  stores.forEach((store) => store.dispatch(spaceflightApi.util.resetApiState()));
  stores = [];
  await flushTimers();
});

describe('response handling', () => {
  it('normalises missing and null fields without inventing content', () => {
    const article = normalizeArticle({
      id: 9,
      title: 'Starship &amp; Super Heavy &#8211; flight 12',
      summary: undefined,
      image_url: 'not a url',
      authors: null as unknown as [],
      news_site: '',
    });
    expect(article).toMatchObject({
      id: 9,
      title: 'Starship & Super Heavy – flight 12',
      summary: '',
      image_url: null,
      authors: [],
      news_site: 'Unknown source',
      launches: [],
      events: [],
    });
  });

  it('builds query parameters and omits empty filters', () => {
    expect(toArticleParams({ ordering: '-published_at', search: '  ' }, 0)).toEqual({
      limit: PAGE_SIZE,
      offset: 0,
      ordering: '-published_at',
    });
    expect(toArticleParams({ ordering: 'published_at', search: ' NASA ', newsSite: 'SpaceNews' }, 30)).toEqual({
      limit: PAGE_SIZE,
      offset: 30,
      ordering: 'published_at',
      search: 'NASA',
      news_site: 'SpaceNews',
    });
  });

  it('flattens pages and drops duplicates caused by shifting offsets', () => {
    expect(flattenPages([page([1, 2, 3], 'n'), page([3, 4], null)]).map((a) => a.id)).toEqual([1, 2, 3, 4]);
    expect(flattenPages(undefined)).toEqual([]);
  });

  it('decodes numeric and named HTML entities', () => {
    expect(decodeHtmlEntities('NASA&#8217;s &quot;Artemis&quot; &hellip; &#x1F680;')).toBe('NASA’s "Artemis" … 🚀');
    expect(decodeHtmlEntities('&unknown; stays')).toBe('&unknown; stays');
  });

  it('maps network errors to a friendly message', () => {
    expect(getApiErrorMessage({ status: 'FETCH_ERROR', error: 'TypeError' })).toBe(NETWORK_ERROR_MESSAGE);
    expect(getApiErrorMessage({ status: 'TIMEOUT_ERROR', error: 'timeout' })).toMatch(/took too long/);
    expect(getApiErrorMessage({ status: 404, data: { detail: 'No Article matches the given query.' } })).toMatch(
      /could not be found/,
    );
  });

  it('explains HTML error pages by their HTTP status', () => {
    const htmlError = (originalStatus: number) =>
      ({ status: 'PARSING_ERROR', originalStatus, data: '<html></html>', error: 'SyntaxError' }) as const;
    expect(getApiErrorMessage(htmlError(502))).toBe(SERVER_ERROR_MESSAGE);
    expect(getApiErrorMessage(htmlError(429))).toBe(TOO_MANY_REQUESTS_MESSAGE);
    expect(getApiErrorMessage(htmlError(200))).toMatch(/unexpected response/);
    expect(isTransientServerError(htmlError(502))).toBe(true);
    expect(isTransientServerError({ status: 404, data: {} })).toBe(false);
    expect(isTransientServerError({ status: 'FETCH_ERROR', error: 'offline' })).toBe(false);
  });
});

describe('RTK Query endpoints', () => {
  it('loads pages with offset pagination and the right query parameters', async () => {
    const requests = routeFetch({
      'offset=0': () => ({ status: 200, body: page([1, 2], 'https://api.spaceflightnewsapi.net/v4/articles/?offset=15') }),
      'offset=15': () => ({ status: 200, body: page([3], null) }),
    });
    const store = newStore();
    const query = { ordering: '-published_at' as const, search: 'NASA' };

    await store.dispatch(spaceflightApi.endpoints.getArticles.initiate(query));
    await store.dispatch(spaceflightApi.endpoints.getArticles.initiate(query, { direction: 'forward' }));

    const state = spaceflightApi.endpoints.getArticles.select(query)(store.getState());
    expect(flattenPages(state.data?.pages).map((a) => a.id)).toEqual([1, 2, 3]);
    expect(state.hasNextPage).toBe(false);
    expect(requests[0].url.pathname).toBe('/v4/articles/');
    expect(Object.fromEntries(requests[0].url.searchParams)).toEqual({
      limit: String(PAGE_SIZE),
      offset: '0',
      ordering: '-published_at',
      search: 'NASA',
    });
  });

  it('fetches a single article by id', async () => {
    const requests = routeFetch({ '/v4/articles/42/': () => ({ status: 200, body: makeArticle(42, { title: 'Hello Mars' }) }) });
    const store = newStore();

    const article = await store.dispatch(spaceflightApi.endpoints.getArticle.initiate(42)).unwrap();

    expect(article.title).toBe('Hello Mars');
    expect(requests[0].url.href).toBe('https://api.spaceflightnewsapi.net/v4/articles/42/');
  });

  it('never sends the DummyJSON token to the Spaceflight News API', async () => {
    const requests = routeFetch({
      'POST https://dummyjson.com/auth/login': () => ({
        status: 200,
        body: { id: 1, username: 'emilys', firstName: 'Emily', lastName: 'Johnson', email: 'e@x.com', accessToken: 'secret-token', refreshToken: 'r' },
      }),
      'spaceflightnewsapi.net': () => ({ status: 200, body: page([1], null) }),
    });
    const store = newStore();
    await store.dispatch(signIn({ username: 'emilys', password: 'emilyspass' }));

    await store.dispatch(spaceflightApi.endpoints.getArticles.initiate({ ordering: '-published_at' }));

    const newsRequest = requests.find((request) => request.url.host === 'api.spaceflightnewsapi.net');
    expect(newsRequest?.authorization).toBeNull();
  });

  it('reports a network failure as an error, not as empty data', async () => {
    const requests = routeFetch({ 'spaceflightnewsapi.net': () => 'network-error' });
    const store = newStore();

    const result = await store.dispatch(spaceflightApi.endpoints.getArticle.initiate(1));

    expect(result.error).toMatchObject({ status: 'FETCH_ERROR' });
    expect(requests).toHaveLength(1); // offline is not retried, so the offline state shows at once
  });

  it('retries a temporary server error page and then loads the articles', async () => {
    let calls = 0;
    const requests = routeFetch({
      'spaceflightnewsapi.net': () =>
        ++calls === 1 ? { status: 502, html: '<html><body>Bad Gateway</body></html>' } : { status: 200, body: page([7], null) },
    });
    const store = newStore();

    const result = await store.dispatch(spaceflightApi.endpoints.getArticles.initiate({ ordering: '-published_at' }));

    expect(result.error).toBeUndefined();
    expect(flattenPages(result.data?.pages).map((a) => a.id)).toEqual([7]);
    expect(requests).toHaveLength(2);
  });

  it('gives up after a few attempts and reports a server problem', async () => {
    const requests = routeFetch({ 'spaceflightnewsapi.net': () => ({ status: 503, html: '<h1>Service Unavailable</h1>' }) });
    const store = newStore();

    const result = await store.dispatch(spaceflightApi.endpoints.getArticle.initiate(1));

    expect(requests).toHaveLength(1 + NEWS_MAX_RETRIES);
    expect(getApiErrorMessage(result.error)).toBe(SERVER_ERROR_MESSAGE);
  });
});

describe('offline article cache', () => {
  it('stores the latest feed and reads it back', async () => {
    await saveLatestArticles([makeArticle(1), makeArticle(2)], new Date('2026-12-13T08:00:00Z'));
    const cached = await loadLatestArticles();
    expect(cached?.savedAt).toBe('2026-12-13T08:00:00.000Z');
    expect(cached?.articles.map((a) => a.id)).toEqual([1, 2]);
  });
});
