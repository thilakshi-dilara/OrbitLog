import { Feather } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '../../theme/tokens';

type Tone = 'error' | 'info' | 'success';

const toneStyles = {
  error: { icon: 'alert-circle', color: colors.danger, background: colors.dangerSurface },
  info: { icon: 'info', color: colors.info, background: colors.infoSurface },
  success: { icon: 'check-circle', color: colors.success, background: colors.successSurface },
} as const;

/** Inline message box. Error banners are announced by screen readers. */
export function Banner({ tone, children }: { tone: Tone; children: ReactNode }) {
  const t = toneStyles[tone];
  return (
    <View
      style={[styles.container, { backgroundColor: t.background, borderColor: t.color }]}
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
    >
      <Feather name={t.icon} size={18} color={t.color} style={styles.icon} />
      <Text style={[styles.text, { color: colors.text }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  icon: { marginTop: 2, marginRight: spacing.sm },
  text: { ...typography.caption, flex: 1, fontSize: 14, lineHeight: 20 },
});
