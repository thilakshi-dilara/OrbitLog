import type { Article } from '../articles/types';

/** A saved article plus the user's personal journal entry for it. */
export interface Favourite {
  /** Snapshot of the article when saved, so it can be read offline. */
  article: Article;
  savedAt: string;
  /** Personal note (plain text). */
  note?: string;
  /** `file://` URI of the photo copied into the app's private document directory. */
  photoUri?: string;
  /** When the note or photo last changed. */
  journalUpdatedAt?: string;
}

export const NOTE_MAX_LENGTH = 1000;
