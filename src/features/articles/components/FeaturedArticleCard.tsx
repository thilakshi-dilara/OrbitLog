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

/** Large hero card: the article photo carries the colour, with a neutral scrim under the caption. */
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
      <View style={styles.bookmark}>
        <FavouriteButton article={article} filled />
      </View>
      <View style={styles.caption}>
        <View style={styles.metaRow}>
          <Text style={styles.source} numberOfLines={1}>
            {article.news_site}
          </Text>
          <Text style={styles.date}> · {formatPublishedDate(article.published_at)}</Text>
        </View>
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
  bookmark: { position: 'absolute', top: spacing.xs, right: spacing.xs },
  caption: { padding: spacing.lg },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  source: { ...typography.source, color: colors.text, flexShrink: 1 },
  date: { ...typography.meta, color: colors.text },
  title: { ...typography.heading, color: colors.text, marginTop: spacing.xs },
});
