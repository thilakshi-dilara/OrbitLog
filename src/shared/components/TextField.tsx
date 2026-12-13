import { Feather } from '@expo/vector-icons';
import { useState, type ComponentProps, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { colors, layout, radii, spacing, typography } from '../../theme/tokens';

type FeatherName = ComponentProps<typeof Feather>['name'];

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  icon: FeatherName;
  error?: string;
  /** Shows an eye toggle and hides the text by default. */
  secret?: boolean;
  ref?: Ref<TextInputInstance>;
}

export function TextField({ label, icon, error, secret = false, ref, ...inputProps }: TextFieldProps) {
  const [hidden, setHidden] = useState(secret);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, focused && styles.inputFocused, !!error && styles.inputError]}>
        <Feather name={icon} size={18} color={error ? colors.danger : colors.textMuted} />
        <TextInput
          {...inputProps}
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          secureTextEntry={hidden}
          accessibilityLabel={label}
          accessibilityHint={error}
          aria-invalid={!!error}
          onFocus={(event) => {
            setFocused(true);
            inputProps.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            inputProps.onBlur?.(event);
          }}
        />
        {secret && (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            style={styles.toggle}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={hidden ? `Show ${label.toLowerCase()}` : `Hide ${label.toLowerCase()}`}
          >
            <Feather name={hidden ? 'eye' : 'eye-off'} size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.lg },
  label: { ...typography.label, color: colors.text, marginBottom: spacing.xs },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.minTouchTarget,
    paddingLeft: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  inputFocused: { borderColor: colors.accent },
  inputError: { borderColor: colors.danger },
  input: {
    ...typography.body,
    flex: 1,
    color: colors.text,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  toggle: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { ...typography.caption, color: colors.danger, marginTop: spacing.xs },
});
