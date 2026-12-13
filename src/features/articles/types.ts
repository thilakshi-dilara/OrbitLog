/**
 * Spaceflight News API v4 types, checked against live responses from
 * https://api.spaceflightnewsapi.net/v4/articles/ (API version 4.39.0).
 */
export interface ArticleAuthor {
  name: string;
  socials: Record<string, string | null> | null;
}

export interface ArticleLaunch {
  launch_id: string;
  provider: string;
}

export interface ArticleEvent {
  event_id: number;
  provider: string;
}

export interface Article {
  id: number;
  title: string;
  authors: ArticleAuthor[];
  url: string;
  image_url: string | null;
  news_site: string;
  summary: string;
  published_at: string;
  updated_at: string;
  featured: boolean;
  launches: ArticleLaunch[];
  events: ArticleEvent[];
}

/** Paginated list response (`/articles/`). */
export interface ArticleListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Article[];
}

/** `/info/` response. */
export interface ApiInfo {
  version: string;
  news_sites: string[];
}

export type ArticleOrdering = '-published_at' | 'published_at';

/** Query arguments for the article list. Every field maps to a documented v4 query parameter. */
export interface ArticleQuery {
  /** Full-text search over title and summary (`search`). */
  search?: string;
  /** Exact news source name (`news_site`). */
  newsSite?: string;
  ordering: ArticleOrdering;
}
