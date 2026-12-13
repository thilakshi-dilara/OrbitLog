import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, layout, radii } from '../../theme/tokens';

export type FeatherName = ComponentProps<typeof Feather>['name'];

interface IconButtonProps {
  icon: FeatherName;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  /** Translucent round background, for buttons placed over images. */
  filled?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** 48dp round icon button with an accessibility label. */
export function IconButton({
  icon,
  label,
  onPress,
  color = colors.text,
  size = 22,
  filled = false,
  disabled = false,
  accessibilityHint,
  selected,
  style,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      style={({ pressed }) => [
        styles.button,
        filled && styles.filled,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Feather name={icon} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.overlay, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
