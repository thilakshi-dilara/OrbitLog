import type { RootState } from '../../store';

export const selectFavourites = (state: RootState) => state.favourites.items;
export const selectFavouritesStatus = (state: RootState) => state.favourites.status;
export const selectFavouriteCount = (state: RootState) => state.favourites.items.length;

export const selectFavourite = (state: RootState, articleId: number) =>
  state.favourites.items.find((item) => item.article.id === articleId);

export const selectIsFavourite = (state: RootState, articleId: number) =>
  state.favourites.items.some((item) => item.article.id === articleId);
