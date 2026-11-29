import { File } from 'expo-file-system';
import { Image, type ImageContentFit } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

interface MediaImageProps {
  uri: string;
  style?: StyleProp<ViewStyle>;
  contentFit?: ImageContentFit;
  compactFallback?: boolean;
}

function checkLocalFileAvailability(uri: string): boolean {
  if (Platform.OS === 'web') return true;
  if (!uri.startsWith('file://')) return true;
  try {
    const file = new File(uri);
    return file.exists;
  } catch {
    return true;
  }
}

export function MediaImage({
  uri,
  style,
  contentFit = 'cover',
  compactFallback = false,
}: MediaImageProps) {
  const theme = useAppTheme();
  const [loading, setLoading] = useState(true);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const fileExists = useMemo(() => checkLocalFileAvailability(uri), [uri]);
  const hasError = !fileExists || failedUri === uri;

  if (hasError) {
    return (
      <View
        style={[
          styles.fallback,
          {
            backgroundColor: theme.surfaceSecondary,
            borderColor: theme.border,
          },
          style,
        ]}
      >
        <ImageOff
          size={compactFallback ? 18 : 24}
          color={theme.textTertiary}
          strokeWidth={1.8}
        />
        {!compactFallback ? (
          <Text style={[styles.fallbackText, { color: theme.textSecondary }]}>
            Image unavailable
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaceSecondary }, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit={contentFit}
        transition={120}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setFailedUri(uri);
        }}
      />
      {loading ? (
        <View style={styles.loaderOverlay}>
          <ActivityIndicator size="small" color={theme.accent} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  loaderOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.sm,
  },
  fallbackText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
});
