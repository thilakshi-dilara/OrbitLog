import AsyncStorage from '@react-native-async-storage/async-storage';

import { normalizeArticle } from '../api/spaceflightApi';
import type { Article } from '../types';

/**
 * Offline copy of the latest Home feed page. Spaceflight News articles are public,
 * so this cache is shared by all accounts and contains no personal data.
 */
const LATEST_KEY = 'orbitlog.cache.latestArticles.v1';
const MAX_CACHED = 30;

export interface CachedFeed {
  savedAt: string;
  articles: Article[];
}

export async function saveLatestArticles(articles: Article[], now = new Date()): Promise<void> {
  if (articles.length === 0) return;
  const payload: CachedFeed = { savedAt: now.toISOString(), articles: articles.slice(0, MAX_CACHED) };
  await AsyncStorage.setItem(LATEST_KEY, JSON.stringify(payload));
}

export async function loadLatestArticles(): Promise<CachedFeed | null> {
  try {
    const raw = await AsyncStorage.getItem(LATEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedFeed>;
    if (typeof parsed.savedAt !== 'string' || !Array.isArray(parsed.articles)) return null;
    const articles = parsed.articles
      .filter((item): item is Article => typeof item === 'object' && item !== null && typeof item.id === 'number')
      .map(normalizeArticle);
    return { savedAt: parsed.savedAt, articles };
  } catch {
    return null; // corrupted cache is ignored, never fatal
  }
}
