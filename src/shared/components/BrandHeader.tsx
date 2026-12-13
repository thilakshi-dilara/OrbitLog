import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../../theme/tokens';
import { OrbitLogo } from './OrbitLogo';

/** OrbitLog logo mark, name and tagline used on the auth screens. */
export function BrandHeader({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.container} accessibilityRole="header">
      <OrbitLogo size={72} />
      <Text style={styles.title}>OrbitLog</Text>
      <Text style={styles.tagline}>Discover Beyond Earth</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginBottom: spacing.xl },
  title: { ...typography.display, color: colors.text, marginTop: spacing.md },
  tagline: { ...typography.label, color: colors.accent, marginTop: spacing.xs, letterSpacing: 1 },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: spacing.lg, textAlign: 'center' },
});
