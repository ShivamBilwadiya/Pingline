import { AlertCircle, RotateCcw } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Retry',
  compact = false,
}: ErrorStateProps) {
  const theme = useAppTheme();

  if (compact) {
    return (
      <View
        style={[
          styles.compactBox,
          {
            backgroundColor: theme.dangerMuted,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.compactLeft}>
          <AlertCircle size={17} color={theme.danger} strokeWidth={2} />
          <Text
            style={[styles.compactText, { color: theme.text }]}
            numberOfLines={2}
          >
            {message}
          </Text>
        </View>
        {onRetry ? (
          <Pressable
            onPress={onRetry}
            hitSlop={8}
            style={({ pressed }) => [
              styles.compactRetry,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <RotateCcw size={13} color={theme.accent} strokeWidth={2.2} />
            <Text style={[styles.compactRetryText, { color: theme.accent }]}>
              {retryLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: theme.dangerMuted,
            borderColor: theme.border,
          },
        ]}
      >
        <AlertCircle size={24} color={theme.danger} strokeWidth={1.9} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.message, { color: theme.textSecondary }]}>
        {message}
      </Text>
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryBtn,
            {
              backgroundColor: theme.accent,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <RotateCcw size={15} color="#FFFFFF" strokeWidth={2.2} />
          <Text style={styles.retryBtnText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
    paddingVertical: Spacing.xxl,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.rowTitle,
    fontSize: 17,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  message: {
    ...Typography.subtitle,
    textAlign: 'center',
    maxWidth: 290,
  },
  retryBtn: {
    marginTop: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  compactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  compactLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  compactText: {
    fontSize: 13,
    lineHeight: 17,
    flex: 1,
  },
  compactRetry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  compactRetryText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
