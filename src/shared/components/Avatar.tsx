import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme/tokens';

interface AvatarProps {
  initials: string;
  imageUri?: string;
  size?: number;
  label: string;
}

/** Profile picture on a raised surface with a hairline, falling back to initials when there is no image or it fails to load. */
export function Avatar({ initials, imageUri, size = 44, label }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  return (
    <View
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      accessible={label.length > 0}
      accessibilityRole={label.length > 0 ? 'image' : undefined}
      accessibilityLabel={label || undefined}
    >
      {imageUri && !failed ? (
        <Image
          source={{ uri: imageUri }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.36) }]}>{initials}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: { color: colors.text, fontWeight: '500' },
});
