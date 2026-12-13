import { useCallback, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import type { TabScreenProps } from '../../../navigation/types';
import { ScreenBackground } from '../../../shared/components/ScreenBackground';
import { SearchBar } from '../../../shared/components/SearchBar';
import { StateView } from '../../../shared/components/StateViews';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { colors, layout, spacing, typography } from '../../../theme/tokens';
import { ArticleCard } from '../../articles/components/ArticleCard';
import type { Article } from '../../articles/types';
import { loadUserFavourites } from '../favouritesThunks';
import { selectFavourites } from '../selectors';

/** Saved articles, read from local storage, so they work offline. */
export function FavouritesScreen({ navigation }: TabScreenProps<'Favourites'>) {
  const dispatch = useAppDispatch();
  const favourites = useAppSelector(selectFavourites);
  const { status, error, ownerKey } = useAppSelector((state) => state.favourites);
  const [filter, setFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const openArticle = useCallback(
    (article: Article) => navigation.navigate('ArticleDetails', { articleId: article.id, preview: article }),
    [navigation],
  );

  const reload = async () => {
    if (!ownerKey) return;
    setRefreshing(true);
    await dispatch(loadUserFavourites(ownerKey));
    setRefreshing(false);
  };

  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? favourites.filter(
        (item) =>
          item.article.title.toLowerCase().includes(needle) ||
          item.article.news_site.toLowerCase().includes(needle) ||
          (item.note ?? '').toLowerCase().includes(needle),
      )
    : favourites;

  let empty: ReactElement | undefined;
  if (status === 'loading') empty = <ActivityIndicator color={colors.accent} style={styles.loading} />;
  else if (status === 'error')
    empty = (
      <StateView
        icon="alert-triangle"
        tone="error"
        title="Saved articles unavailable"
        message={error ?? 'Could not load your saved articles.'}
        actionLabel="Try again"
        onAction={() => void reload()}
      />
    );
  else if (favourites.length === 0)
    empty = (
      <StateView
        icon="bookmark"
        title="Your star chart is empty"
        message="Tap the bookmark on any article to save it here. Saved articles are available offline."
        actionLabel="Explore articles"
        onAction={() => navigation.navigate('Explore')}
      />
    );
  else empty = <StateView icon="search" title="No matches" message="No saved article matches your search." />;

  return (
    <ScreenBackground>
      <FlatList
        data={visible}
        keyExtractor={(item) => String(item.article.id)}
        renderItem={({ item }) => (
          <ArticleCard article={item.article} onPress={openArticle} hasJournal={!!item.note || !!item.photoUri} />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              Favourites
            </Text>
            <Text style={styles.subtitle}>
              {favourites.length === 0
                ? 'Your personal collection of space stories'
                : `${favourites.length} saved ${favourites.length === 1 ? 'article' : 'articles'} · available offline`}
            </Text>
            {favourites.length > 0 ? (
              <View style={styles.search}>
                <SearchBar value={filter} onChangeText={setFilter} placeholder="Search saved articles and notes" />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={empty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void reload()}
            tintColor={colors.accent}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.xxl },
  header: { paddingTop: spacing.md, marginBottom: spacing.lg },
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  search: { marginTop: spacing.lg },
  loading: { marginTop: spacing.xxl },
});
