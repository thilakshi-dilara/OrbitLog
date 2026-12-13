import { IconButton } from '../../../shared/components/IconButton';
import { colors } from '../../../theme/tokens';
import { useFavouriteToggle } from '../../favourites/hooks/useFavouriteToggle';
import type { Article } from '../types';

/** Bookmark toggle. Reads Redux, so every screen showing the article updates at once. */
export function FavouriteButton({ article, filled = false }: { article: Article; filled?: boolean }) {
  const { isSaved, toggle } = useFavouriteToggle(article);
  return (
    <IconButton
      icon="bookmark"
      onPress={toggle}
      filled={filled}
      color={isSaved ? colors.favourite : colors.text}
      label={isSaved ? `Remove "${article.title}" from favourites` : `Save "${article.title}" to favourites`}
      selected={isSaved}
    />
  );
}
