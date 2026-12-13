import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { colors } from '../../theme/tokens';

/** OrbitLog mark: a planet inside a flat cyan orbit ring with a small satellite. */
export function OrbitLogo({ size = 64 }: { size?: number }) {
  const ring = Math.max(2, Math.round(size / 32));
  const satellite = Math.max(8, Math.round(size * 0.16));
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel="OrbitLog logo">
      <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderWidth: ring }]}>
        <Feather name="globe" size={Math.round(size * 0.44)} color={colors.accent} />
      </View>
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
  ring: { alignItems: 'center', justifyContent: 'center', borderColor: colors.accent },
  satellite: {
    position: 'absolute',
    backgroundColor: colors.text,
    borderWidth: 2,
    borderColor: colors.background,
  },
});
