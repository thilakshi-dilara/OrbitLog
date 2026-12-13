import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors } from '../../theme/tokens';

interface ScreenBackgroundProps {
  children: ReactNode;
  /** Safe-area edges to pad. Tab screens skip `bottom` because the tab bar handles it. */
  edges?: Edge[];
}

/** Plain deep-space ink backdrop. The article photography carries the colour, not the chrome. */
export function ScreenBackground({ children, edges = ['top', 'left', 'right'] }: ScreenBackgroundProps) {
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
});
