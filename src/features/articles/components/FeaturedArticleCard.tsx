import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RemoteImage } from '../../../shared/components/RemoteImage';
import { formatPublishedDate } from '../../../shared/utils/formatDate';
import { colors, gradients, radii, spacing, typography } from '../../../theme/tokens';
import type { Article } from '../types';
import { FavouriteButton } from './FavouriteButton';

interface FeaturedArticleCardProps {
  article: Article;
  width: number;
  onPress: (article: Article) => void;
}

/** Large hero card with the article image and a gradient caption. */
export const FeaturedArticleCard = memo(function FeaturedArticleCard({ article, width, onPress }: FeaturedArticleCardProps) {
  return (
    <Pressable
      onPress={() => onPress(article)}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Featured: ${article.title}. ${article.news_site}`}
      accessibilityHint="Opens the article details"
    >
      <RemoteImage key={article.image_url ?? 'none'} uri={article.image_url} style={StyleSheet.absoluteFill} iconSize={40} />
      <LinearGradient colors={gradients.card} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>FEATURED</Text>
      </View>
      <View style={styles.bookmark}>
        <FavouriteButton article={article} filled />
      </View>
      <View style={styles.caption}>
        <Text style={styles.source} numberOfLines={1}>
          {article.news_site} · {formatPublishedDate(article.published_at)}
        </Text>
        <Text style={styles.title} numberOfLines={3}>
          {article.title}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    height: 240,
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'flex-end',
  },
  pressed: { opacity: 0.9 },
  badge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.purpleDeep,
  },
  badgeText: { ...typography.overline, color: colors.text },
  bookmark: { position: 'absolute', top: spacing.xs, right: spacing.xs },
  caption: { padding: spacing.lg },
  source: { ...typography.overline, color: colors.accent, textTransform: 'uppercase' },
  title: { ...typography.heading, color: colors.text, marginTop: spacing.xs },
});
