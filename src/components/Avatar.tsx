import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AvatarTones } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

interface AvatarProps {
  name: string;
  uri?: string | null;
  tone?: string;
  size?: number;
  isOnline?: boolean;
  ringColor?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  uri,
  tone = AvatarTones.slate,
  size = 48,
  isOnline = false,
  ringColor,
}: AvatarProps) {
  const theme = useAppTheme();
  const dotSize = Math.max(10, Math.round(size * 0.24));
  const dotBorder = Math.max(2, Math.round(size * 0.045));
  const fontSize = Math.round(size * 0.36);

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: theme.surfaceSecondary,
          }}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: tone,
            },
          ]}
        >
          <Text
            style={[styles.initials, { fontSize }]}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {getInitials(name)}
          </Text>
        </View>
      )}

      {isOnline ? (
        <View
          style={[
            styles.onlineDot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: theme.online,
              borderWidth: dotBorder,
              borderColor: ringColor ?? theme.background,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
});
