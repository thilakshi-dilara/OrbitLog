import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { gradients, colors } from '../../theme/tokens';

interface AvatarProps {
  initials: string;
  imageUri?: string;
  size?: number;
  label: string;
}

/** Profile picture with a gradient ring, falling back to initials when there is no image or it fails to load. */
export function Avatar({ initials, imageUri, size = 44, label }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const inner = size - 4;
  return (
    <LinearGradient
      colors={gradients.brand}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }]}
      accessible={label.length > 0}
      accessibilityRole={label.length > 0 ? 'image' : undefined}
      accessibilityLabel={label || undefined}
    >
      <View style={[styles.inner, { width: inner, height: inner, borderRadius: inner / 2 }]}>
        {imageUri && !failed ? (
          <Image
            source={{ uri: imageUri }}
            style={{ width: inner, height: inner, borderRadius: inner / 2 }}
            onError={() => setFailed(true)}
          />
        ) : (
          <Text style={[styles.initials, { fontSize: Math.round(size * 0.36) }]}>{initials}</Text>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  inner: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: colors.text, fontWeight: '700' },
});
