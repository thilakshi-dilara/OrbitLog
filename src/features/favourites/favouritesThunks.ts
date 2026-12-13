import type { AppDispatch, RootState } from '../../store';
import { createAppThunk } from '../../store/createAppThunk';
import type { Article } from '../articles/types';
import {
  favouritesFailed,
  favouritesLoaded,
  favouritesLoading,
  favouritesReplaced,
} from './favouritesSlice';
import { FavouritesCorruptedError, loadFavourites, saveFavourites } from './storage/favouritesStorage';
import { deletePhoto, persistPhoto } from './storage/photoStorage';
import { NOTE_MAX_LENGTH, type Favourite } from './types';

export const STORAGE_WRITE_ERROR = 'Could not save your change on this device. Please try again.';
export const SIGNED_OUT_ERROR = 'Please sign in to save articles.';

/** Loads the signed-in user's favourites from AsyncStorage into Redux. */
export const loadUserFavourites = createAppThunk('favourites/load', async (ownerKey: string, { dispatch }) => {
  dispatch(favouritesLoading(ownerKey));
  try {
    const items = await loadFavourites(ownerKey);
    dispatch(favouritesLoaded({ ownerKey, items }));
  } catch (error) {
    const message =
      error instanceof FavouritesCorruptedError
        ? 'Your saved articles could not be read. Pull down to try again.'
        : 'Could not load your saved articles. Pull down to try again.';
    dispatch(favouritesFailed({ ownerKey, error: message }));
  }
});

/**
 * Optimistically shows `next`, then writes it. If the write fails the previous
 * list is restored and the error is rethrown, so the UI never shows unsaved data.
 */
async function commit(dispatch: AppDispatch, ownerKey: string, previous: Favourite[], next: Favourite[]) {
  dispatch(favouritesReplaced({ ownerKey, items: next }));
  try {
    await saveFavourites(ownerKey, next);
  } catch {
    dispatch(favouritesReplaced({ ownerKey, items: previous }));
    throw new Error(STORAGE_WRITE_ERROR);
  }
}

function currentOwner(getState: () => RootState): { ownerKey: string; items: Favourite[] } | null {
  const { ownerKey, status, items } = getState().favourites;
  return ownerKey && status === 'ready' ? { ownerKey, items } : null;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : STORAGE_WRITE_ERROR);

/** Saves the article if it is not saved yet, otherwise removes it (and its photo). Resolves to the new saved state. */
export const toggleFavourite = createAppThunk<boolean, Article, { rejectValue: string }>(
  'favourites/toggle',
  async (article, { dispatch, getState, rejectWithValue }) => {
    const owner = currentOwner(getState);
    if (!owner) return rejectWithValue(SIGNED_OUT_ERROR);
    const existing = owner.items.find((item) => item.article.id === article.id);
    try {
      if (existing) {
        await commit(dispatch, owner.ownerKey, owner.items, owner.items.filter((item) => item !== existing));
        deletePhoto(existing.photoUri);
        return false;
      }
      const favourite: Favourite = { article, savedAt: new Date().toISOString() };
      await commit(dispatch, owner.ownerKey, owner.items, [favourite, ...owner.items]);
      return true;
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
  },
);

/** What to do with the journal photo when saving. */
export type PhotoChange = { kind: 'keep' } | { kind: 'remove' } | { kind: 'replace'; sourceUri: string };

export interface JournalInput {
  article: Article;
  note: string;
  photo: PhotoChange;
}

/**
 * Saves a personal note and photo for an article. The article is saved as a
 * favourite first if needed. A new photo is copied to permanent storage before the
 * list is written; the old file is deleted only after the write succeeds.
 */
export const saveJournalEntry = createAppThunk<Favourite, JournalInput, { rejectValue: string }>(
  'favourites/saveJournal',
  async ({ article, note, photo }, { dispatch, getState, rejectWithValue }) => {
    const owner = currentOwner(getState);
    if (!owner) return rejectWithValue(SIGNED_OUT_ERROR);
    const existing = owner.items.find((item) => item.article.id === article.id);
    const trimmed = note.trim().slice(0, NOTE_MAX_LENGTH);

    let newPhotoUri: string | undefined;
    if (photo.kind === 'replace') {
      try {
        newPhotoUri = await persistPhoto(owner.ownerKey, article.id, photo.sourceUri);
      } catch {
        return rejectWithValue('Could not save the photo on this device. Please try another photo.');
      }
    }

    const previousPhoto = existing?.photoUri;
    const photoUri = photo.kind === 'keep' ? previousPhoto : newPhotoUri;
    const updated: Favourite = {
      article: existing?.article ?? article,
      savedAt: existing?.savedAt ?? new Date().toISOString(),
      note: trimmed.length > 0 ? trimmed : undefined,
      photoUri,
      journalUpdatedAt: new Date().toISOString(),
    };
    const next = existing
      ? owner.items.map((item) => (item === existing ? updated : item))
      : [updated, ...owner.items];

    try {
      await commit(dispatch, owner.ownerKey, owner.items, next);
    } catch (error) {
      deletePhoto(newPhotoUri); // roll back the copied file
      return rejectWithValue(messageOf(error));
    }
    if (photo.kind !== 'keep' && previousPhoto && previousPhoto !== photoUri) deletePhoto(previousPhoto);
    return updated;
  },
);

/** Removes the note and photo but keeps the article saved. */
export const deleteJournalEntry = createAppThunk<void, number, { rejectValue: string }>(
  'favourites/deleteJournal',
  async (articleId, { dispatch, getState, rejectWithValue }) => {
    const owner = currentOwner(getState);
    if (!owner) return rejectWithValue(SIGNED_OUT_ERROR);
    const existing = owner.items.find((item) => item.article.id === articleId);
    if (!existing) return undefined;
    const cleared: Favourite = { article: existing.article, savedAt: existing.savedAt };
    try {
      await commit(
        dispatch,
        owner.ownerKey,
        owner.items,
        owner.items.map((item) => (item === existing ? cleared : item)),
      );
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
    deletePhoto(existing.photoUri);
    return undefined;
  },
);
