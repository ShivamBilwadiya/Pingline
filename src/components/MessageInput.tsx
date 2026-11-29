import { Image } from 'expo-image';
import { ArrowUp, Check, ImagePlus, Pencil, Reply, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radii, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Message } from '@/types/messaging';

interface MessageInputProps {
  text: string;
  onChangeText: (value: string) => void;
  pendingImageUri: string | null;
  onClearImage: () => void;
  onPickImage: () => void;
  onSend: () => void;
  replyTarget?: { message: Message; senderName: string } | null;
  onCancelReply?: () => void;
  editingMessage?: Message | null;
  onCancelEdit?: () => void;
}

export function MessageInput({
  text,
  onChangeText,
  pendingImageUri,
  onClearImage,
  onPickImage,
  onSend,
  replyTarget,
  onCancelReply,
  editingMessage,
  onCancelEdit,
}: MessageInputProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const isEditing = Boolean(editingMessage);
  const canSend = isEditing
    ? text.trim().length > 0
    : text.trim().length > 0 || Boolean(pendingImageUri);

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          paddingBottom: Math.max(insets.bottom, Spacing.sm),
        },
      ]}
    >
      {editingMessage ? (
        <View
          style={[
            styles.contextBanner,
            {
              borderBottomColor: theme.borderSubtle,
              borderLeftColor: theme.accent,
            },
          ]}
        >
          <Pencil size={15} color={theme.accent} strokeWidth={2} />
          <View style={styles.contextTextBlock}>
            <Text style={[styles.contextTitle, { color: theme.accent }]}>
              Editing message
            </Text>
            <Text
              style={[styles.contextPreview, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {editingMessage.text}
            </Text>
          </View>
          <Pressable
            onPress={onCancelEdit}
            hitSlop={8}
            accessibilityLabel="Cancel editing"
            accessibilityRole="button"
            style={styles.contextClose}
          >
            <X size={16} color={theme.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>
      ) : replyTarget ? (
        <View
          style={[
            styles.contextBanner,
            {
              borderBottomColor: theme.borderSubtle,
              borderLeftColor: theme.accent,
            },
          ]}
        >
          <Reply size={15} color={theme.accent} strokeWidth={2} />
          <View style={styles.contextTextBlock}>
            <Text style={[styles.contextTitle, { color: theme.accent }]}>
              Replying to {replyTarget.senderName}
            </Text>
            <Text
              style={[styles.contextPreview, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {replyTarget.message.text
                ? replyTarget.message.text
                : replyTarget.message.imageUri
                  ? 'Photo'
                  : 'Message'}
            </Text>
          </View>
          <Pressable
            onPress={onCancelReply}
            hitSlop={8}
            accessibilityLabel="Cancel reply"
            accessibilityRole="button"
            style={styles.contextClose}
          >
            <X size={16} color={theme.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>
      ) : null}

      {pendingImageUri && !isEditing ? (
        <View
          style={[
            styles.previewContainer,
            { borderBottomColor: theme.borderSubtle },
          ]}
        >
          <View style={styles.previewCard}>
            <Image
              source={{ uri: pendingImageUri }}
              style={[
                styles.previewImage,
                { backgroundColor: theme.surfaceSecondary },
              ]}
              contentFit="cover"
            />
            <Pressable
              onPress={onClearImage}
              accessibilityLabel="Cancel attached image"
              accessibilityRole="button"
              style={[
                styles.removeImageButton,
                { backgroundColor: theme.text },
              ]}
            >
              <X size={13} color={theme.background} strokeWidth={2.5} />
            </Pressable>
          </View>
          <View style={styles.previewMeta}>
            <Text style={[styles.previewTitle, { color: theme.text }]}>
              Image ready to attach
            </Text>
            <Text
              style={[styles.previewSubtitle, { color: theme.textSecondary }]}
            >
              Will be copied to local app storage when sent
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.bar}>
        {!isEditing ? (
          <Pressable
            onPress={onPickImage}
            hitSlop={8}
            accessibilityLabel="Attach image from gallery"
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.attachButton,
              {
                backgroundColor: theme.surfaceSecondary,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <ImagePlus
              size={20}
              color={theme.textSecondary}
              strokeWidth={1.9}
            />
          </Pressable>
        ) : null}

        <View
          style={[
            styles.inputShell,
            {
              backgroundColor: theme.background,
              borderColor: theme.border,
            },
          ]}
        >
          <TextInput
            value={text}
            onChangeText={onChangeText}
            placeholder={isEditing ? 'Edit message' : 'Message'}
            placeholderTextColor={theme.textTertiary}
            style={[styles.input, { color: theme.text }]}
            multiline
            maxLength={2000}
            textAlignVertical="center"
            accessibilityLabel={isEditing ? 'Edit message text' : 'Message text'}
          />
        </View>

        <Pressable
          onPress={onSend}
          disabled={!canSend}
          accessibilityLabel={isEditing ? 'Save edited message' : 'Send message'}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.sendButton,
            {
              backgroundColor: canSend ? theme.accent : theme.surfaceSecondary,
              opacity: pressed && canSend ? 0.85 : 1,
            },
          ]}
        >
          {isEditing ? (
            <Check
              size={19}
              color={canSend ? theme.accentText : theme.textTertiary}
              strokeWidth={2.4}
            />
          ) : (
            <ArrowUp
              size={20}
              color={canSend ? theme.accentText : theme.textTertiary}
              strokeWidth={2.3}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  contextBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 2.5,
    paddingLeft: Spacing.sm,
  },
  contextTextBlock: {
    flex: 1,
    gap: 1,
  },
  contextTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  contextPreview: {
    fontSize: 13,
  },
  contextClose: {
    padding: 4,
  },
  previewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  previewCard: {
    width: 64,
    height: 64,
    position: 'relative',
  },
  previewImage: {
    width: 64,
    height: 64,
    borderRadius: Radii.md,
  },
  removeImageButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMeta: {
    flex: 1,
    gap: 2,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  previewSubtitle: {
    fontSize: 12,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputShell: {
    flex: 1,
    minHeight: 40,
    maxHeight: 112,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  input: {
    fontSize: 15,
    lineHeight: 20,
    paddingTop: 0,
    paddingBottom: 0,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
