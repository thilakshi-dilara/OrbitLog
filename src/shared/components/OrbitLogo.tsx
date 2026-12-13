import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { colors, gradients } from '../../theme/tokens';

/** OrbitLog mark: a planet inside a gradient orbit ring with a small satellite. */
export function OrbitLogo({ size = 64 }: { size?: number }) {
  const inner = size - 6;
  const satellite = Math.max(8, Math.round(size * 0.16));
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel="OrbitLog logo">
      <LinearGradient
        colors={gradients.brand}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <View style={[styles.inner, { width: inner, height: inner, borderRadius: inner / 2 }]}>
          <Feather name="globe" size={Math.round(size * 0.44)} color={colors.accent} />
        </View>
      </LinearGradient>
      <View
        style={[
          styles.satellite,
          { width: satellite, height: satellite, borderRadius: satellite / 2, top: size * 0.04, right: size * 0.04 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  inner: { backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  satellite: {
    position: 'absolute',
    backgroundColor: colors.purple,
    borderWidth: 2,
    borderColor: colors.background,
  },
});
