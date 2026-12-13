import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { TabScreenProps } from '../../../navigation/types';
import { Avatar } from '../../../shared/components/Avatar';
import { Banner } from '../../../shared/components/Banner';
import { ScreenBackground } from '../../../shared/components/ScreenBackground';
import { SearchBar } from '../../../shared/components/SearchBar';
import { SectionHeader } from '../../../shared/components/SectionHeader';
import { Skeleton } from '../../../shared/components/Skeleton';
import { ErrorState, StateView } from '../../../shared/components/StateViews';
import { formatRelativeTime } from '../../../shared/utils/formatDate';
import { greetingForHour } from '../../../shared/utils/text';
import { useAppSelector } from '../../../store/hooks';
import { colors, layout, spacing, typography } from '../../../theme/tokens';
import { ArticleCard } from '../../articles/components/ArticleCard';
import { ArticleListSkeleton } from '../../articles/components/ArticleSkeletons';
import { FeaturedArticleCard } from '../../articles/components/FeaturedArticleCard';
import { useArticleFeed } from '../../articles/hooks/useArticleFeed';
import { loadLatestArticles, saveLatestArticles, type CachedFeed } from '../../articles/storage/articleCache';
import type { Article, ArticleQuery } from '../../articles/types';
import { SignOutButton } from '../../auth/components/SignOutButton';
import { initials } from '../../auth/types';

const LATEST_QUERY: ArticleQuery = { ordering: '-published_at' };
const FEATURED_COUNT = 5;

export function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const user = useAppSelector((state) => state.auth.user);
  const feed = useArticleFeed(LATEST_QUERY);
  const { width } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [offlineFeed, setOfflineFeed] = useState<CachedFeed | null>(null);

  // Keep an offline copy of the newest articles; read it back when the network fails.
  useEffect(() => {
    if (feed.articles.length > 0) {
      saveLatestArticles(feed.articles).catch(() => undefined);
    }
  }, [feed.articles]);
  useEffect(() => {
    if (feed.isError && feed.articles.length === 0) {
      let active = true;
      loadLatestArticles().then((cached) => {
        if (active) setOfflineFeed(cached);
      });
      return () => {
        active = false;
      };
    }
    return undefined;
  }, [feed.isError, feed.articles.length]);

  const showingOffline = feed.articles.length === 0 && !!offlineFeed && offlineFeed.articles.length > 0;
  const source = showingOffline ? offlineFeed.articles : feed.articles;

  const { featured, latest } = useMemo(() => {
    const withImages = source.filter((article) => article.image_url).slice(0, FEATURED_COUNT);
    const featuredIds = new Set(withImages.map((article) => article.id));
    return { featured: withImages, latest: source.filter((article) => !featuredIds.has(article.id)) };
  }, [source]);

  const openArticle = useCallback(
    (article: Article) => navigation.navigate('ArticleDetails', { articleId: article.id, preview: article }),
    [navigation],
  );
  const submitSearch = () => {
    const query = search.trim();
    navigation.navigate('Explore', { query, requestId: Date.now() });
    setSearch('');
  };

  const featuredWidth = Math.min(width - layout.screenPadding * 2, 420);
  const firstName = user?.firstName || 'Explorer';

  const header = (
    <View>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Text style={styles.brand}>
            Orbit<Text style={styles.brandAccent}>Log</Text>
          </Text>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
            accessibilityLabel="Open your profile"
            style={styles.avatarButton}
          >
            {user ? <Avatar initials={initials(user)} imageUri={user.image} size={40} label="" /> : null}
          </Pressable>
          <SignOutButton />
        </View>
      </View>

      <Text style={styles.greeting}>{greetingForHour(new Date().getHours())},</Text>
      <Text style={styles.name} accessibilityRole="header" numberOfLines={1}>
        {firstName} 🚀
      </Text>
      <Text style={styles.subtitle}>Here’s what’s happening beyond Earth today.</Text>

      <View style={styles.search}>
        <SearchBar value={search} onChangeText={setSearch} onSubmit={submitSearch} placeholder="Search space news" />
      </View>

      {showingOffline ? (
        <Banner tone="info">
          {`You’re offline. Showing articles saved ${formatRelativeTime(offlineFeed.savedAt).toLowerCase()}. Pull down to retry.`}
        </Banner>
      ) : feed.isError && !feed.isLoadMoreError && feed.articles.length > 0 ? (
        <Banner tone="error">{`${feed.errorMessage} Showing the articles already loaded. Pull down to retry.`}</Banner>
      ) : null}

      {feed.isInitialLoading && source.length === 0 ? (
        <View>
          <SectionHeader title="Featured" />
          <Skeleton height={240} radius={24} />
          <View style={styles.sectionGap}>
            <SectionHeader title="Latest space news" />
          </View>
        </View>
      ) : null}

      {featured.length > 0 ? (
        <View>
          <SectionHeader title="Featured" />
          <FlatList
            horizontal
            data={featured}
            keyExtractor={(item) => `featured-${item.id}`}
            renderItem={({ item }) => <FeaturedArticleCard article={item} width={featuredWidth} onPress={openArticle} />}
            ItemSeparatorComponent={FeaturedSeparator}
            showsHorizontalScrollIndicator={false}
            snapToInterval={featuredWidth + spacing.md}
            decelerationRate="fast"
            contentContainerStyle={styles.featuredList}
            style={styles.featuredBleed}
          />
          <View style={styles.sectionGap}>
            <SectionHeader
              title="Latest space news"
              actionLabel="See all"
              onAction={() => navigation.navigate('Explore', { query: '', requestId: Date.now() })}
            />
          </View>
        </View>
      ) : null}
    </View>
  );

  let empty: ReactElement | undefined;
  if (feed.isInitialLoading) empty = <ArticleListSkeleton />;
  else if (feed.isError && !showingOffline)
    empty = <ErrorState message={feed.errorMessage ?? ''} onRetry={() => void feed.retry()} />;
  else if (!showingOffline && featured.length === 0)
    empty = <StateView icon="radio" title="No news yet" message="No articles were returned. Pull down to refresh." />;

  return (
    <ScreenBackground>
      <FlatList
        data={latest}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <ArticleCard article={item} onPress={openArticle} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          feed.isFetchingNextPage ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} accessibilityLabel="Loading more articles" />
          ) : feed.isLoadMoreError && feed.articles.length > 0 ? (
            <Banner tone="error">{`${feed.errorMessage} Pull down to retry.`}</Banner>
          ) : !feed.hasNextPage && feed.articles.length > 0 ? (
            <Text style={styles.end}>You’ve reached the edge of the universe ✨</Text>
          ) : undefined
        }
        onEndReached={showingOffline ? undefined : feed.loadMore}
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
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
      />
    </ScreenBackground>
  );
}

function FeaturedSeparator() {
  return <View style={{ width: spacing.md }} />;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.xxl },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  brand: { ...typography.title, color: colors.text },
  brandAccent: { color: colors.accent },
  topActions: { flexDirection: 'row', alignItems: 'center' },
  avatarButton: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  greeting: { ...typography.body, color: colors.textMuted, marginTop: spacing.lg },
  name: { ...typography.display, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  search: { marginTop: spacing.lg, marginBottom: spacing.xl },
  featuredBleed: { marginHorizontal: -layout.screenPadding },
  featuredList: { paddingHorizontal: layout.screenPadding },
  sectionGap: { marginTop: spacing.xl },
  footer: { marginVertical: spacing.xl },
  end: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginVertical: spacing.xl },
});
