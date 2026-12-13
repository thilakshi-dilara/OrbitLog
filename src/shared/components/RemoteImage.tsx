import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { colors } from '../../theme/tokens';

interface RemoteImageProps {
  uri: string | null | undefined;
  style: StyleProp<ImageStyle>;
  iconSize?: number;
}

/**
 * Network image with a themed placeholder for missing, slow or broken URLs.
 * Keyed by `uri` by callers that recycle rows, so a failure never sticks to the next item.
 */
export function RemoteImage({ uri, style, iconSize = 28 }: RemoteImageProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = !!uri && failedUri !== uri;

  return (
    <View style={[styles.frame, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      <LinearGradient colors={['#1E1B4B', '#0F172A']} style={StyleSheet.absoluteFill} />
      <View style={styles.placeholder}>
        <Feather name="image" size={iconSize} color={colors.textMuted} />
      </View>
      {showImage ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailedUri(uri)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.surfaceRaised },
  placeholder: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
