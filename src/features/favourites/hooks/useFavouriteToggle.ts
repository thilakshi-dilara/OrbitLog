import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import type { Article } from '../../articles/types';
import { toggleFavourite } from '../favouritesThunks';
import { selectFavourite } from '../selectors';

/**
 * Save/remove an article. Removing one that has a personal note or photo asks
 * first, because that journal entry is deleted with it.
 */
export function useFavouriteToggle(article: Article | undefined) {
  const dispatch = useAppDispatch();
  const favourite = useAppSelector((state) => (article ? selectFavourite(state, article.id) : undefined));
  const isSaved = !!favourite;

  const toggle = useCallback(() => {
    if (!article) return;
    const run = async () => {
      const result = await dispatch(toggleFavourite(article));
      if (toggleFavourite.rejected.match(result)) {
        Alert.alert('Could not update favourites', result.payload ?? 'Please try again.');
      }
    };
    if (favourite && (favourite.note || favourite.photoUri)) {
      Alert.alert('Remove from favourites?', 'Your personal note and photo for this article will also be deleted.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => void run() },
      ]);
      return;
    }
    void run();
  }, [article, dispatch, favourite]);

  return { isSaved, favourite, toggle };
}
