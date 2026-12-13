import { Feather } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RemoteImage } from '../../../shared/components/RemoteImage';
import { formatRelativeTime } from '../../../shared/utils/formatDate';
import { colors, radii, spacing, typography } from '../../../theme/tokens';
import type { Article } from '../types';
import { FavouriteButton } from './FavouriteButton';

interface ArticleCardProps {
  article: Article;
  onPress: (article: Article) => void;
  /** Small badge shown on Favourites when the article has a note or photo. */
  hasJournal?: boolean;
}

/** List row: thumbnail, source, time, title, short summary and bookmark. */
export const ArticleCard = memo(function ArticleCard({ article, onPress, hasJournal = false }: ArticleCardProps) {
  return (
    <Pressable
      onPress={() => onPress(article)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${article.news_site}, ${formatRelativeTime(article.published_at)}`}
      accessibilityHint="Opens the article details"
    >
      <RemoteImage key={article.image_url ?? 'none'} uri={article.image_url} style={styles.thumb} iconSize={22} />
      <View style={styles.body}>
        <View style={styles.metaRow}>
          <Text style={styles.source} numberOfLines={1}>
            {article.news_site}
          </Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.time}>{formatRelativeTime(article.published_at)}</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {article.title}
        </Text>
        {article.summary ? (
          <Text style={styles.summary} numberOfLines={2}>
            {article.summary}
          </Text>
        ) : null}
        <View style={styles.footer}>
          <View style={styles.readMore}>
            <Text style={styles.readMoreText}>View details</Text>
            <Feather name="arrow-right" size={14} color={colors.accent} />
          </View>
          {hasJournal ? (
            <View style={styles.journalBadge} accessibilityLabel="Has a personal note or photo">
              <Feather name="edit-3" size={12} color={colors.purple} />
              <Text style={styles.journalText}>Journal</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.bookmark}>
        <FavouriteButton article={article} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  pressed: { opacity: 0.85 },
  thumb: { width: 96, height: 112, borderRadius: radii.md },
  body: { flex: 1, marginLeft: spacing.md, paddingRight: spacing.xl },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  source: { ...typography.overline, color: colors.accent, flexShrink: 1, textTransform: 'uppercase' },
  dot: { ...typography.caption, color: colors.textMuted, marginHorizontal: spacing.xs },
  time: { ...typography.caption, color: colors.textMuted },
  title: { ...typography.label, fontSize: 15, lineHeight: 20, color: colors.text, marginTop: spacing.xs },
  summary: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  footer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  readMore: { flexDirection: 'row', alignItems: 'center' },
  readMoreText: { ...typography.caption, color: colors.accent, fontWeight: '600', marginRight: spacing.xs },
  journalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
  },
  journalText: { ...typography.caption, fontSize: 11, color: colors.purple, marginLeft: 4 },
  bookmark: { position: 'absolute', top: spacing.xs, right: spacing.xs },
});
