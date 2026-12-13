import { createApi, fetchBaseQuery, retry, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';

import { decodeHtmlEntities } from '../../../shared/utils/text';
import type { ApiInfo, Article, ArticleListResponse, ArticleQuery } from '../types';

export const SPACEFLIGHT_BASE_URL = 'https://api.spaceflightnewsapi.net/v4/';
export const PAGE_SIZE = 15;
export const NEWS_TIMEOUT_MS = 15_000;
/** Extra attempts after a temporary server failure. */
export const NEWS_MAX_RETRIES = 2;
const RETRY_DELAY_MS = 600;

/**
 * True for failures that usually pass on their own: 5xx, 429, or a non-JSON error
 * page from a busy server or proxy (RTK reports that as PARSING_ERROR). Offline and
 * timeout errors are not retried, so the offline state appears without delay.
 */
export function isTransientServerError(error: FetchBaseQueryError): boolean {
  if (error.status === 'PARSING_ERROR') {
    const status = error.originalStatus;
    return status < 400 || status === 429 || status >= 500;
  }
  return typeof error.status === 'number' && (error.status === 429 || error.status >= 500);
}

const newsBaseQuery = retry(fetchBaseQuery({ baseUrl: SPACEFLIGHT_BASE_URL, timeout: NEWS_TIMEOUT_MS }), {
  retryCondition: (error, _args, { attempt }) =>
    attempt <= NEWS_MAX_RETRIES && isTransientServerError(error as FetchBaseQueryError),
  backoff: (attempt) => new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt)),
});

/**
 * Normalises one API article: tolerates missing/null fields and decodes the HTML
 * entities some news sources leave in titles and summaries. Never invents content.
 */
export function normalizeArticle(raw: Partial<Article> & { id: number }): Article {
  const text = (value: unknown) => (typeof value === 'string' ? decodeHtmlEntities(value).trim() : '');
  return {
    id: raw.id,
    title: text(raw.title) || 'Untitled article',
    authors: Array.isArray(raw.authors)
      ? raw.authors.filter((author) => author && typeof author.name === 'string' && author.name.trim().length > 0)
      : [],
    url: typeof raw.url === 'string' ? raw.url : '',
    image_url: typeof raw.image_url === 'string' && /^https?:\/\//i.test(raw.image_url) ? raw.image_url : null,
    news_site: text(raw.news_site) || 'Unknown source',
    summary: text(raw.summary),
    published_at: typeof raw.published_at === 'string' ? raw.published_at : '',
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : '',
    featured: raw.featured === true,
    launches: Array.isArray(raw.launches) ? raw.launches : [],
    events: Array.isArray(raw.events) ? raw.events : [],
  };
}

export function normalizeListResponse(response: ArticleListResponse): ArticleListResponse {
  return {
    count: typeof response.count === 'number' ? response.count : 0,
    next: response.next ?? null,
    previous: response.previous ?? null,
    results: Array.isArray(response.results) ? response.results.map(normalizeArticle) : [],
  };
}

/** Converts the UI query into Spaceflight News query parameters, omitting empty values. */
export function toArticleParams(query: ArticleQuery, offset: number): Record<string, string | number> {
  const params: Record<string, string | number> = { limit: PAGE_SIZE, offset, ordering: query.ordering };
  const search = query.search?.trim();
  if (search) params.search = search;
  if (query.newsSite) params.news_site = query.newsSite;
  return params;
}

/**
 * Public Spaceflight News API. This base query never sends auth headers: DummyJSON
 * tokens stay with DummyJSON.
 */
export const spaceflightApi = createApi({
  reducerPath: 'spaceflightApi',
  baseQuery: newsBaseQuery,
  keepUnusedDataFor: 300,
  endpoints: (build) => ({
    getArticles: build.infiniteQuery<ArticleListResponse, ArticleQuery, number>({
      infiniteQueryOptions: {
        initialPageParam: 0,
        getNextPageParam: (lastPage, _allPages, lastOffset) =>
          lastPage.next && lastPage.results.length > 0 ? lastOffset + PAGE_SIZE : undefined,
      },
      query: ({ queryArg, pageParam }) => ({ url: 'articles/', params: toArticleParams(queryArg, pageParam) }),
      transformResponse: normalizeListResponse,
    }),
    getArticle: build.query<Article, number>({
      query: (id) => `articles/${id}/`,
      transformResponse: normalizeArticle,
    }),
    getNewsSites: build.query<string[], void>({
      query: () => 'info/',
      transformResponse: (info: ApiInfo) =>
        Array.isArray(info.news_sites) ? [...info.news_sites].sort((a, b) => a.localeCompare(b)) : [],
      keepUnusedDataFor: 3600,
    }),
  }),
});

export const { useGetArticlesInfiniteQuery, useGetArticleQuery, useGetNewsSitesQuery } = spaceflightApi;

/** Flattens loaded pages and drops duplicates (offset paging can repeat items when new articles are published). */
export function flattenPages(pages: ArticleListResponse[] | undefined): Article[] {
  if (!pages) return [];
  const seen = new Set<number>();
  const articles: Article[] = [];
  for (const page of pages) {
    for (const article of page.results) {
      if (seen.has(article.id)) continue;
      seen.add(article.id);
      articles.push(article);
    }
  }
  return articles;
}
