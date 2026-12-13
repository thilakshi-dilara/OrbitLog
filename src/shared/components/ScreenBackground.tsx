import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, gradients } from '../../theme/tokens';

interface ScreenBackgroundProps {
  children: ReactNode;
  /** Safe-area edges to pad. Tab screens skip `bottom` because the tab bar handles it. */
  edges?: Edge[];
}

/** Deep-space gradient backdrop with a few static "stars". Static, so it costs nothing while scrolling. */
export function ScreenBackground({ children, edges = ['top', 'left', 'right'] }: ScreenBackgroundProps) {
  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {STARS.map((star, index) => (
          <View
            key={index}
            style={[
              styles.star,
              { top: star.top, left: star.left, width: star.size, height: star.size, opacity: star.opacity },
            ]}
          />
        ))}
      </View>
      <SafeAreaView style={styles.safe} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const STARS = [
  { top: '6%', left: '12%', size: 2, opacity: 0.6 },
  { top: '11%', left: '78%', size: 3, opacity: 0.5 },
  { top: '22%', left: '45%', size: 2, opacity: 0.35 },
  { top: '34%', left: '88%', size: 2, opacity: 0.45 },
  { top: '48%', left: '8%', size: 3, opacity: 0.3 },
  { top: '63%', left: '67%', size: 2, opacity: 0.4 },
  { top: '76%', left: '25%', size: 2, opacity: 0.35 },
  { top: '88%', left: '84%', size: 3, opacity: 0.3 },
] as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  safe: { flex: 1 },
  star: { position: 'absolute', borderRadius: 2, backgroundColor: '#FFFFFF' },
});
