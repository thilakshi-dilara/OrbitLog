import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert, Image, Linking, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppScreenProps } from '../../../navigation/types';
import { Banner } from '../../../shared/components/Banner';
import { IconButton } from '../../../shared/components/IconButton';
import { PrimaryButton } from '../../../shared/components/PrimaryButton';
import { RemoteImage } from '../../../shared/components/RemoteImage';
import { Skeleton } from '../../../shared/components/Skeleton';
import { ErrorState } from '../../../shared/components/StateViews';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { formatPublishedDateTime, formatRelativeTime } from '../../../shared/utils/formatDate';
import { useAppSelector } from '../../../store/hooks';
import { colors, gradients, layout, radii, spacing, typography } from '../../../theme/tokens';
import { useFavouriteToggle } from '../../favourites/hooks/useFavouriteToggle';
import { selectFavourite } from '../../favourites/selectors';
import { photoExists } from '../../favourites/storage/photoStorage';
import { useGetArticleQuery } from '../api/spaceflightApi';
import type { Article } from '../types';

const HERO_HEIGHT = 300;

/**
 * Shows one article by id. Data priority: fresh API response → the tapped list item
 * (`preview`) → the saved favourite snapshot. Each candidate is checked against the
 * route's `articleId`, so opening article B never shows article A's content.
 */
export function ArticleDetailsScreen({ navigation, route }: AppScreenProps<'ArticleDetails'>) {
  const { articleId, preview } = route.params;
  const insets = useSafeAreaInsets();
  const { data, error, isError, isFetching, refetch } = useGetArticleQuery(articleId);
  const saved = useAppSelector((state) => selectFavourite(state, articleId));

  const article: Article | undefined =
    (data?.id === articleId ? data : undefined) ??
    (preview?.id === articleId ? preview : undefined) ??
    saved?.article;
  const { isSaved, toggle } = useFavouriteToggle(article);

  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Tabs', { screen: 'Home' }));

  const topBar = (
    <>
      {/* Scrim keeps scrolled text readable under the status bar and floating buttons. */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.background, 'rgba(8,13,28,0.85)', 'rgba(8,13,28,0)']}
        locations={[0, 0.6, 1]}
        style={[styles.scrim, { height: insets.top + 72 }]}
      />
      <View style={[styles.topBar, { top: insets.top + spacing.xs }]}>
        <IconButton icon="arrow-left" label="Go back" onPress={goBack} filled />
        {article ? (
          <View style={styles.topActions}>
            <IconButton icon="share-2" label="Share article" onPress={() => void shareArticle(article)} filled />
            <IconButton
              icon="bookmark"
              label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
              onPress={toggle}
              filled
              selected={isSaved}
              color={isSaved ? colors.favourite : colors.text}
            />
          </View>
        ) : null}
      </View>
    </>
  );

  if (!article) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 72 }]}>
        {isError ? (
          <ErrorState
            message={getApiErrorMessage(error, 'Could not load this article.')}
            onRetry={() => void refetch()}
          />
        ) : (
          <View style={styles.content} accessibilityLabel="Loading article" accessible>
            <Skeleton height={HERO_HEIGHT - 80} radius={radii.lg} />
            <Skeleton width="40%" height={12} style={styles.skeletonGap} />
            <Skeleton height={22} style={styles.skeletonGap} />
            <Skeleton width="70%" height={22} style={styles.skeletonGapSmall} />
            <Skeleton height={14} style={styles.skeletonGap} />
            <Skeleton height={14} style={styles.skeletonGapSmall} />
          </View>
        )}
        {topBar}
      </View>
    );
  }

  const authors = article.authors.map((author) => author.name).join(', ');
  const wasUpdated =
    !!article.updated_at &&
    !!article.published_at &&
    Date.parse(article.updated_at) - Date.parse(article.published_at) > 60 * 60 * 1000;
  const showStaleNotice = isError && data?.id !== articleId;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}>
        <View style={styles.hero}>
          <RemoteImage key={article.image_url ?? 'none'} uri={article.image_url} style={StyleSheet.absoluteFill} iconSize={48} />
          <LinearGradient colors={['rgba(8,13,28,0.55)', 'rgba(8,13,28,0)', colors.background]} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />
        </View>

        <View style={styles.content}>
          {showStaleNotice ? (
            <Banner tone="info">
              {`Showing a saved copy. ${getApiErrorMessage(error, 'Could not refresh this article.')}`}
            </Banner>
          ) : null}

          <View style={styles.metaRow}>
            <View style={styles.sourcePill}>
              <Feather name="radio" size={12} color={colors.accent} />
              <Text style={styles.sourceText} numberOfLines={1}>
                {article.news_site}
              </Text>
            </View>
            {isFetching ? <Text style={styles.updating}>Updating…</Text> : null}
          </View>

          <Text style={styles.title} accessibilityRole="header">
            {article.title}
          </Text>

          <View style={styles.infoList}>
            <InfoRow icon="calendar" text={`${formatPublishedDateTime(article.published_at)} · ${formatRelativeTime(article.published_at)}`} />
            {wasUpdated ? <InfoRow icon="refresh-cw" text={`Updated ${formatPublishedDateTime(article.updated_at)}`} /> : null}
            {authors ? <InfoRow icon="user" text={`By ${authors}`} /> : null}
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Summary</Text>
          <Text style={styles.summary} selectable>
            {article.summary || 'No summary was provided for this article. Open the full article to read it at the source.'}
          </Text>
          <Text style={styles.sourceNote}>
            OrbitLog shows the summary provided by the Spaceflight News API. The full story is published by{' '}
            {article.news_site}.
          </Text>

          <View style={styles.actions}>
            <PrimaryButton
              label="Read full article"
              icon="external-link"
              onPress={() => void openArticleUrl(article.url)}
              disabled={!article.url}
              accessibilityHint={`Opens ${article.news_site} in your browser`}
            />
            <View style={styles.actionRow}>
              <View style={styles.flex}>
                <PrimaryButton label="Share" icon="share-2" variant="outline" onPress={() => void shareArticle(article)} />
              </View>
              <View style={styles.actionGap} />
              <View style={styles.flex}>
                <PrimaryButton
                  label={isSaved ? 'Saved' : 'Save'}
                  icon="bookmark"
                  variant="outline"
                  onPress={toggle}
                  accessibilityHint={isSaved ? 'Removes this article from favourites' : 'Adds this article to favourites'}
                />
              </View>
            </View>
          </View>

          {article.launches.length > 0 || article.events.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Related launches & events</Text>
              {article.launches.map((launch) => (
                <InfoRow key={launch.launch_id} icon="navigation" text={`Launch ${launch.launch_id.slice(0, 8)} · ${launch.provider}`} />
              ))}
              {article.events.map((event) => (
                <InfoRow key={event.event_id} icon="star" text={`Event #${event.event_id} · ${event.provider}`} />
              ))}
            </View>
          ) : null}

          <JournalSection
            isSaved={isSaved}
            note={saved?.note}
            photoUri={saved?.photoUri}
            updatedAt={saved?.journalUpdatedAt}
            onEdit={() => navigation.navigate('EditJournal', { articleId: article.id })}
            onSave={toggle}
          />
        </View>
      </ScrollView>
      {topBar}
    </View>
  );
}

function InfoRow({ icon, text }: { icon: 'calendar' | 'refresh-cw' | 'user' | 'navigation' | 'star'; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={14} color={colors.textMuted} style={styles.infoIcon} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
  );
}

interface JournalSectionProps {
  isSaved: boolean;
  note?: string;
  photoUri?: string;
  updatedAt?: string;
  onEdit: () => void;
  onSave: () => void;
}

function JournalSection({ isSaved, note, photoUri, updatedAt, onEdit, onSave }: JournalSectionProps) {
  const hasPhoto = !!photoUri && photoExists(photoUri);
  const hasEntry = !!note || hasPhoto;
  return (
    <LinearGradient colors={gradients.surface} style={styles.journal}>
      <View style={styles.journalHeader}>
        <Feather name="book-open" size={18} color={colors.purple} />
        <Text style={styles.journalTitle}>My mission journal</Text>
      </View>
      {!isSaved ? (
        <>
          <Text style={styles.journalText}>Save this article to add your own notes and a photo to it.</Text>
          <View style={styles.journalAction}>
            <PrimaryButton label="Save article" icon="bookmark" variant="outline" onPress={onSave} />
          </View>
        </>
      ) : hasEntry ? (
        <>
          {hasPhoto ? (
            <Image source={{ uri: photoUri }} style={styles.journalPhoto} accessibilityLabel="Your photo for this article" />
          ) : photoUri ? (
            <Text style={styles.journalMuted}>Your photo is no longer available on this device.</Text>
          ) : null}
          {note ? (
            <Text style={styles.journalNote} selectable>
              {note}
            </Text>
          ) : null}
          {updatedAt ? <Text style={styles.journalMuted}>Edited {formatRelativeTime(updatedAt).toLowerCase()}</Text> : null}
          <View style={styles.journalAction}>
            <PrimaryButton label="Edit note & photo" icon="edit-3" variant="outline" onPress={onEdit} />
          </View>
        </>
      ) : (
        <>
          <Text style={styles.journalText}>Add a personal note or a photo to remember why this story matters to you.</Text>
          <View style={styles.journalAction}>
            <PrimaryButton label="Add note or photo" icon="plus" variant="outline" onPress={onEdit} />
          </View>
        </>
      )}
    </LinearGradient>
  );
}

async function shareArticle(article: Article) {
  try {
    await Share.share({
      title: article.title,
      message: article.url ? `${article.title}\n\n${article.url}\n\nShared from OrbitLog` : article.title,
      url: article.url || undefined,
    });
  } catch {
    Alert.alert('Could not share', 'Sharing is not available right now.');
  }
}

async function openArticleUrl(url: string) {
  if (!/^https?:\/\//i.test(url)) {
    Alert.alert('Link unavailable', 'This article does not have a valid web link.');
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open link', 'No app is available to open this article.');
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  hero: { height: HERO_HEIGHT, backgroundColor: colors.surface },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  topActions: { flexDirection: 'row', gap: spacing.sm },
  content: { paddingHorizontal: layout.screenPadding, marginTop: -spacing.xl },
  skeletonGap: { marginTop: spacing.xl },
  skeletonGapSmall: { marginTop: spacing.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 1,
  },
  sourceText: { ...typography.overline, color: colors.accent, textTransform: 'uppercase', flexShrink: 1 },
  updating: { ...typography.caption, color: colors.textMuted },
  title: { ...typography.title, fontSize: 24, lineHeight: 31, color: colors.text, marginTop: spacing.md },
  infoList: { marginTop: spacing.md, gap: spacing.xs },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start' },
  infoIcon: { marginTop: 3, marginRight: spacing.sm },
  infoText: { ...typography.caption, color: colors.textMuted, flex: 1 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xl },
  sectionTitle: { ...typography.heading, color: colors.text, marginBottom: spacing.sm },
  summary: { ...typography.body, fontSize: 17, lineHeight: 27, color: colors.text },
  sourceNote: { ...typography.caption, color: colors.textMuted, marginTop: spacing.md, fontStyle: 'italic' },
  actions: { marginTop: spacing.xl, gap: spacing.md },
  actionRow: { flexDirection: 'row' },
  actionGap: { width: spacing.md },
  card: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  journal: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  journalHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  journalTitle: { ...typography.heading, color: colors.text },
  journalText: { ...typography.body, color: colors.textMuted },
  journalPhoto: { width: '100%', aspectRatio: 4 / 3, borderRadius: radii.md, marginBottom: spacing.md },
  journalNote: { ...typography.body, color: colors.text, lineHeight: 24 },
  journalMuted: { ...typography.caption, color: colors.textMuted, marginTop: spacing.sm },
  journalAction: { marginTop: spacing.lg },
});
