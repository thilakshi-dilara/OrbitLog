import AsyncStorage from '@react-native-async-storage/async-storage';

import { normalizeArticle } from '../../articles/api/spaceflightApi';
import type { Favourite } from '../types';

/**
 * Favourites are stored per user under `orbitlog.favourites.v1.<userKey>`, so one
 * account can never read another's list, and a list survives sign-out and restarts.
 */
export const favouritesKey = (ownerKey: string) => `orbitlog.favourites.v1.${ownerKey}`;

export class FavouritesCorruptedError extends Error {
  constructor() {
    super('Your saved articles could not be read.');
    this.name = 'FavouritesCorruptedError';
  }
}

function parseFavourite(value: unknown): Favourite | null {
  if (typeof value !== 'object' || value === null) return null;
  const record = value as Record<string, unknown>;
  const article = record.article as { id?: unknown } | undefined;
  if (!article || typeof article.id !== 'number' || typeof record.savedAt !== 'string') return null;
  return {
    article: normalizeArticle(article as { id: number }),
    savedAt: record.savedAt,
    note: typeof record.note === 'string' && record.note.length > 0 ? record.note : undefined,
    photoUri: typeof record.photoUri === 'string' && record.photoUri.length > 0 ? record.photoUri : undefined,
    journalUpdatedAt: typeof record.journalUpdatedAt === 'string' ? record.journalUpdatedAt : undefined,
  };
}

/**
 * Reads a user's favourites. Invalid entries are skipped and duplicates removed.
 * Throws `FavouritesCorruptedError` if the stored value is not JSON at all, so the
 * caller can tell the user instead of silently overwriting their data.
 */
export async function loadFavourites(ownerKey: string): Promise<Favourite[]> {
  const raw = await AsyncStorage.getItem(favouritesKey(ownerKey));
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new FavouritesCorruptedError();
  }
  if (!Array.isArray(parsed)) throw new FavouritesCorruptedError();
  const seen = new Set<number>();
  const favourites: Favourite[] = [];
  for (const item of parsed) {
    const favourite = parseFavourite(item);
    if (!favourite || seen.has(favourite.article.id)) continue;
    seen.add(favourite.article.id);
    favourites.push(favourite);
  }
  return favourites;
}

export async function saveFavourites(ownerKey: string, favourites: Favourite[]): Promise<void> {
  await AsyncStorage.setItem(favouritesKey(ownerKey), JSON.stringify(favourites));
}
