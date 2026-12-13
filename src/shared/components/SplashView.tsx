import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../../theme/tokens';
import { OrbitLogo } from './OrbitLogo';
import { ScreenBackground } from './ScreenBackground';

/** Branded launch screen shown while the stored session is checked. */
export function SplashView() {
  return (
    <ScreenBackground edges={['top', 'bottom']}>
      <View style={styles.container} accessibilityLabel="OrbitLog is restoring your session">
        <OrbitLogo size={96} />
        <Text style={styles.title}>OrbitLog</Text>
        <Text style={styles.tagline}>Discover Beyond Earth</Text>
        <ActivityIndicator size="large" color={colors.accent} style={styles.spinner} />
        <Text style={styles.status}>Preparing for launch…</Text>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  title: { ...typography.display, color: colors.text, marginTop: spacing.lg },
  tagline: { ...typography.label, color: colors.accent, marginTop: spacing.xs, letterSpacing: 1 },
  spinner: { marginTop: spacing.xxl },
  status: { ...typography.caption, color: colors.textMuted, marginTop: spacing.md },
});
