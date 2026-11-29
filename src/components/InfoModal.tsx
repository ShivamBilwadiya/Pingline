import { X } from 'lucide-react-native';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

export interface InfoRow {
  label: string;
  value: string;
}

interface InfoModalProps {
  visible: boolean;
  title: string;
  description?: string;
  rows?: InfoRow[];
  footerNote?: string;
  onClose: () => void;
}

export function InfoModal({
  visible,
  title,
  description,
  rows,
  footerNote,
  onClose,
}: InfoModalProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: theme.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              paddingBottom: Math.max(insets.bottom, Spacing.lg),
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close"
              style={styles.closeBtn}
            >
              <X size={20} color={theme.textSecondary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            showsVerticalScrollIndicator={false}
          >
            {description ? (
              <Text style={[styles.description, { color: theme.textSecondary }]}>
                {description}
              </Text>
            ) : null}

            {rows && rows.length > 0 ? (
              <View
                style={[
                  styles.table,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                {rows.map((item, idx) => (
                  <View
                    key={item.label}
                    style={[
                      styles.row,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: theme.border,
                      },
                    ]}
                  >
                    <Text style={[styles.rowLabel, { color: theme.textSecondary }]}>
                      {item.label}
                    </Text>
                    <Text style={[styles.rowValue, { color: theme.text }]}>
                      {item.value}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {footerNote ? (
              <Text style={[styles.footerNote, { color: theme.textTertiary }]}>
                {footerNote}
              </Text>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  card: {
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    maxHeight: '78%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.headerTitle,
    fontSize: 18,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    flexGrow: 0,
  },
  description: {
    ...Typography.body,
    marginBottom: Spacing.lg,
  },
  table: {
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
  },
  rowLabel: {
    fontSize: 14,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  footerNote: {
    ...Typography.meta,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
});
