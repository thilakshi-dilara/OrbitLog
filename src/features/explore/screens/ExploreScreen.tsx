import { useCallback, useMemo, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { TabScreenProps } from '../../../navigation/types';
import { Banner } from '../../../shared/components/Banner';
import { Chip } from '../../../shared/components/Chip';
import { ScreenBackground } from '../../../shared/components/ScreenBackground';
import { SearchBar } from '../../../shared/components/SearchBar';
import { ErrorState, StateView } from '../../../shared/components/StateViews';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';
import { colors, layout, radii, spacing, typography } from '../../../theme/tokens';
import { useGetNewsSitesQuery } from '../../articles/api/spaceflightApi';
import { ArticleCard } from '../../articles/components/ArticleCard';
import { ArticleListSkeleton } from '../../articles/components/ArticleSkeletons';
import { useArticleFeed } from '../../articles/hooks/useArticleFeed';
import type { Article, ArticleOrdering, ArticleQuery } from '../../articles/types';

const SORT_OPTIONS: { value: ArticleOrdering; label: string }[] = [
  { value: '-published_at', label: 'Newest' },
  { value: 'published_at', label: 'Oldest' },
];

/** Popular sources shown before /info/ responds (or if it fails). All appear in the live API's news_sites list. */
const FALLBACK_SOURCES = ['NASA', 'SpaceNews', 'Spaceflight Now', 'ESA', 'Space.com', 'NASASpaceflight'];

export function ExploreScreen({ navigation, route }: TabScreenProps<'Explore'>) {
  const [search, setSearch] = useState(route.params?.query ?? '');
  const [newsSite, setNewsSite] = useState<string | undefined>(undefined);
  const [ordering, setOrdering] = useState<ArticleOrdering>('-published_at');
  const debouncedSearch = useDebouncedValue(search.trim(), 450);
  const { data: sites } = useGetNewsSitesQuery();

  // A search handed over from Home replaces the current one (adjusting state during render, not in an effect).
  const requestId = route.params?.requestId;
  const [handledRequest, setHandledRequest] = useState(requestId);
  if (requestId !== handledRequest) {
    setHandledRequest(requestId);
    setSearch(route.params?.query ?? '');
  }

  const query: ArticleQuery = useMemo(
    () => ({ search: debouncedSearch || undefined, newsSite, ordering }),
    [debouncedSearch, newsSite, ordering],
  );
  const feed = useArticleFeed(query);
  const isTyping = search.trim() !== debouncedSearch;

  const openArticle = useCallback(
    (article: Article) => navigation.navigate('ArticleDetails', { articleId: article.id, preview: article }),
    [navigation],
  );

  const sources = sites && sites.length > 0 ? sites : FALLBACK_SOURCES;
  const hasFilters = !!debouncedSearch || !!newsSite;

  let empty: ReactElement | undefined;
  if (feed.isInitialLoading || isTyping) empty = <ArticleListSkeleton count={5} />;
  else if (feed.isError) empty = <ErrorState message={feed.errorMessage ?? ''} onRetry={() => void feed.retry()} />;
  else
    empty = (
      <StateView
        icon="search"
        title="No articles found"
        message={
          hasFilters
            ? 'Nothing matched your search. Try a different keyword or source.'
            : 'No articles are available right now.'
        }
        actionLabel={hasFilters ? 'Clear filters' : undefined}
        onAction={
          hasFilters
            ? () => {
                setSearch('');
                setNewsSite(undefined);
              }
            : undefined
        }
      />
    );

  return (
    <ScreenBackground>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Explore
        </Text>
        <Text style={styles.subtitle}>Search thousands of spaceflight stories</Text>
        <View style={styles.search}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search by keyword, e.g. NASA" />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipsBleed}
          keyboardShouldPersistTaps="handled"
        >
          <Chip label="All sources" selected={!newsSite} onPress={() => setNewsSite(undefined)} />
          {sources.map((site) => (
            <Chip
              key={site}
              label={site}
              selected={newsSite === site}
              onPress={() => setNewsSite((current) => (current === site ? undefined : site))}
            />
          ))}
        </ScrollView>

        <View style={styles.toolbar}>
          <Text style={styles.count} accessibilityLiveRegion="polite">
            {feed.isInitialLoading || isTyping
              ? 'Searching…'
              : feed.isError
                ? ' '
                : `${feed.totalCount.toLocaleString()} ${feed.totalCount === 1 ? 'result' : 'results'}`}
          </Text>
          <View style={styles.segment} accessibilityRole="radiogroup" accessibilityLabel="Sort order">
            {SORT_OPTIONS.map((option) => {
              const selected = ordering === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setOrdering(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Sort by ${option.label.toLowerCase()} first`}
                  style={[styles.segmentItem, selected && styles.segmentSelected]}
                >
                  <Text style={[styles.segmentLabel, selected && styles.segmentLabelSelected]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <FlatList
        data={isTyping ? [] : feed.articles}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ArticleCard article={item} onPress={openArticle} />}
        ListEmptyComponent={empty}
        ListFooterComponent={
          feed.isFetchingNextPage ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} accessibilityLabel="Loading more articles" />
          ) : feed.isError && feed.articles.length > 0 ? (
            <Banner tone="error">{`${feed.errorMessage} Pull down to retry.`}</Banner>
          ) : undefined
        }
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={feed.isRefreshing}
            onRefresh={() => void feed.refresh()}
            tintColor={colors.accent}
            colors={[colors.primary]}
            progressBackgroundColor={colors.surface}
          />
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.md },
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  search: { marginTop: spacing.lg },
  chipsBleed: { marginHorizontal: -layout.screenPadding, marginTop: spacing.md, flexGrow: 0 },
  chips: { paddingHorizontal: layout.screenPadding },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  count: { ...typography.meta, color: colors.textMuted, flexShrink: 1 },
  segment: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 3,
  },
  segmentItem: { minHeight: 36, paddingHorizontal: spacing.md, justifyContent: 'center', borderRadius: radii.pill },
  segmentSelected: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  segmentLabel: { ...typography.label, color: colors.textMuted },
  segmentLabelSelected: { color: colors.text },
  list: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  footer: { marginVertical: spacing.xl },
});
