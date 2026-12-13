import { StyleSheet, View } from 'react-native';

import { Skeleton } from '../../../shared/components/Skeleton';
import { colors, radii, spacing } from '../../../theme/tokens';

export function ArticleCardSkeleton() {
  return (
    <View style={styles.card}>
      <Skeleton width={96} height={112} radius={radii.md} />
      <View style={styles.body}>
        <Skeleton width="40%" height={10} />
        <Skeleton height={14} style={styles.gap} />
        <Skeleton width="80%" height={14} style={styles.gapSmall} />
        <Skeleton width="90%" height={10} style={styles.gap} />
        <Skeleton width="60%" height={10} style={styles.gapSmall} />
      </View>
    </View>
  );
}

/** Loading placeholder for a list of article cards. */
export function ArticleListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View accessibilityLabel="Loading articles" accessible>
      {Array.from({ length: count }, (_, index) => (
        <ArticleCardSkeleton key={index} />
      ))}
    </View>
  );
}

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
  body: { flex: 1, marginLeft: spacing.md },
  gap: { marginTop: spacing.md },
  gapSmall: { marginTop: spacing.sm },
});
