import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { Favourite } from './types';

export type FavouritesStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface FavouritesState {
  /** `userKey` of the account these favourites belong to. Null while signed out. */
  ownerKey: string | null;
  status: FavouritesStatus;
  /** Newest first. One entry per article id. */
  items: Favourite[];
  error: string | null;
}

const initialState: FavouritesState = { ownerKey: null, status: 'idle', items: [], error: null };

const favouritesSlice = createSlice({
  name: 'favourites',
  initialState,
  reducers: {
    favouritesLoading(state, action: PayloadAction<string>) {
      state.ownerKey = action.payload;
      state.status = 'loading';
      state.items = [];
      state.error = null;
    },
    favouritesLoaded(state, action: PayloadAction<{ ownerKey: string; items: Favourite[] }>) {
      if (state.ownerKey !== action.payload.ownerKey) return; // result for an account that is no longer signed in
      state.status = 'ready';
      state.items = action.payload.items;
      state.error = null;
    },
    favouritesFailed(state, action: PayloadAction<{ ownerKey: string; error: string }>) {
      if (state.ownerKey !== action.payload.ownerKey) return;
      state.status = 'error';
      state.items = [];
      state.error = action.payload.error;
    },
    /** Replaces the whole list (used for optimistic updates and their rollback). */
    favouritesReplaced(state, action: PayloadAction<{ ownerKey: string; items: Favourite[] }>) {
      if (state.ownerKey !== action.payload.ownerKey) return;
      state.items = action.payload.items;
    },
    /** Drops everything from memory on sign-out. Stored favourites are untouched. */
    favouritesCleared() {
      return initialState;
    },
  },
});

export const { favouritesLoading, favouritesLoaded, favouritesFailed, favouritesReplaced, favouritesCleared } =
  favouritesSlice.actions;
export const favouritesReducer = favouritesSlice.reducer;
