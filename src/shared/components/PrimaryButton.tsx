import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, layout, radii, spacing, typography } from '../../theme/tokens';
import type { FeatherName } from './IconButton';

type Variant = 'solid' | 'ghost' | 'outline' | 'danger';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: Variant;
  icon?: FeatherName;
  accessibilityHint?: string;
}

const variantColors: Record<Variant, { text: string; background: string; border: string }> = {
  solid: { text: colors.onPrimary, background: colors.primary, border: colors.primary },
  ghost: { text: colors.accent, background: 'transparent', border: 'transparent' },
  outline: { text: colors.text, background: colors.surface, border: colors.border },
  danger: { text: colors.danger, background: colors.dangerSurface, border: colors.danger },
};

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'solid',
  icon,
  accessibilityHint,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  const palette = variantColors[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: palette.background, borderColor: palette.border },
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon ? <Feather name={icon} size={18} color={palette.text} style={styles.icon} /> : null}
          <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  content: { flexDirection: 'row', alignItems: 'center' },
  icon: { marginRight: spacing.sm },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.6 },
  label: { ...typography.label, fontSize: 16 },
});
