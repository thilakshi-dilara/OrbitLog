import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { layout, spacing } from '../../theme/tokens';
import { ScreenBackground } from './ScreenBackground';

/**
 * Safe-area, keyboard-aware, scrollable container for forms.
 * `behavior="padding"` on both platforms: Expo apps are edge-to-edge on Android,
 * so the window no longer resizes for the keyboard by itself.
 */
export function FormScreen({ children }: { children: ReactNode }) {
  return (
    <ScreenBackground edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : spacing.lg}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
});
