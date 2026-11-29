import {
  AlertCircle,
  Archive,
  ArchiveRestore,
  Check,
  Clock,
  Image as ImageIcon,
  Pin,
  PinOff,
  Trash2,
  VolumeX,
} from 'lucide-react-native';
import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { Avatar } from '@/components/Avatar';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { triggerLightHaptic } from '@/services/haptics';
import { Contact, Conversation, Message } from '@/types/messaging';
import { formatConversationTime } from '@/utils/formatTime';

interface ConversationRowProps {
  conversation: Conversation;
  contact: Contact;
  lastMessage?: Message;
  draftText?: string;
  showPreviews: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onTogglePin: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
}

export function ConversationRow({
  conversation,
  contact,
  lastMessage,
  draftText,
  showPreviews,
  onPress,
  onLongPress,
  onTogglePin,
  onToggleArchive,
  onDelete,
}: ConversationRowProps) {
  const theme = useAppTheme();
  const swipeableRef = useRef<SwipeableMethods>(null);

  const closeSwipe = () => {
    swipeableRef.current?.close();
  };

  const renderLeftActions = () => (
    <View style={styles.leftActions}>
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          closeSwipe();
          onTogglePin();
        }}
        style={[styles.swipeAction, { backgroundColor: theme.accent }]}
      >
        {conversation.isPinned ? (
          <PinOff size={20} color="#FFFFFF" strokeWidth={2} />
        ) : (
          <Pin size={20} color="#FFFFFF" strokeWidth={2} />
        )}
        <Text style={styles.swipeActionText}>
          {conversation.isPinned ? 'Unpin' : 'Pin'}
        </Text>
      </Pressable>
    </View>
  );

  const renderRightActions = () => (
    <View style={styles.rightActions}>
      <Pressable
        onPress={() => {
          triggerLightHaptic();
          closeSwipe();
          onToggleArchive();
        }}
        style={[styles.swipeAction, { backgroundColor: theme.warning }]}
      >
        {conversation.isArchived ? (
          <ArchiveRestore size={20} color="#FFFFFF" strokeWidth={2} />
        ) : (
          <Archive size={20} color="#FFFFFF" strokeWidth={2} />
        )}
        <Text style={styles.swipeActionText}>
          {conversation.isArchived ? 'Unarchive' : 'Archive'}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => {
          triggerLightHaptic();
          closeSwipe();
          onDelete();
        }}
        style={[styles.swipeAction, { backgroundColor: theme.danger }]}
      >
        <Trash2 size={20} color="#FFFFFF" strokeWidth={2} />
        <Text style={styles.swipeActionText}>Delete</Text>
      </Pressable>
    </View>
  );

  const renderPreviewContent = () => {
    if (draftText && draftText.trim().length > 0) {
      return (
        <View style={styles.previewRow}>
          <Text style={[styles.draftPrefix, { color: theme.danger }]}>
            Draft:{' '}
          </Text>
          <Text
            style={[styles.previewText, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {draftText.trim()}
          </Text>
        </View>
      );
    }

    if (!lastMessage) {
      return (
        <Text
          style={[styles.previewText, { color: theme.textTertiary }]}
          numberOfLines={1}
        >
          No messages yet
        </Text>
      );
    }

    if (!showPreviews && conversation.unreadCount > 0) {
      return (
        <Text
          style={[
            styles.previewText,
            { color: theme.textSecondary, fontWeight: '500' },
          ]}
          numberOfLines={1}
        >
          New message
        </Text>
      );
    }

    const isMe = lastMessage.sender === 'me';
    const hasImage = Boolean(lastMessage.imageUri);
    const previewBody = lastMessage.text
      ? lastMessage.text
      : hasImage
        ? 'Photo'
        : '';

    return (
      <View style={styles.previewRow}>
        {isMe ? (
          <View style={styles.statusIconWrap}>
            {lastMessage.status === 'sending' ? (
              <Clock size={13} color={theme.textTertiary} strokeWidth={2.2} />
            ) : lastMessage.status === 'failed' ? (
              <AlertCircle size={13} color={theme.danger} strokeWidth={2.2} />
            ) : (
              <Check size={14} color={theme.accent} strokeWidth={2.2} />
            )}
          </View>
        ) : null}

        {hasImage ? (
          <ImageIcon
            size={14}
            color={theme.textSecondary}
            strokeWidth={2}
            style={styles.mediaIcon}
          />
        ) : null}

        <Text
          style={[
            styles.previewText,
            {
              color:
                lastMessage.status === 'failed' && isMe
                  ? theme.danger
                  : conversation.unreadCount > 0
                    ? theme.text
                    : theme.textSecondary,
              fontWeight: conversation.unreadCount > 0 ? '500' : '400',
            },
          ]}
          numberOfLines={1}
        >
          {previewBody}
        </Text>
      </View>
    );
  };

  const displayTimestamp = lastMessage
    ? formatConversationTime(lastMessage.createdAt)
    : formatConversationTime(conversation.updatedAt);

  return (
    <ReanimatedSwipeable
      ref={swipeableRef}
      friction={2}
      leftThreshold={36}
      rightThreshold={36}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
    >
      <Pressable
        onPress={onPress}
        onLongPress={() => {
          triggerLightHaptic();
          onLongPress();
        }}
        delayLongPress={320}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? theme.surfaceSecondary : theme.background,
          },
        ]}
      >
        <Avatar
          name={contact.name}
          uri={contact.avatarUri}
          tone={contact.avatarTone}
          size={50}
          isOnline={contact.isOnline}
          ringColor={theme.background}
        />

        <View style={styles.content}>
          <View style={styles.topLine}>
            <View style={styles.nameRow}>
              <Text
                style={[styles.name, { color: theme.text }]}
                numberOfLines={1}
              >
                {contact.name}
              </Text>
              {conversation.isPinned ? (
                <Pin
                  size={13}
                  color={theme.textTertiary}
                  strokeWidth={2}
                  style={styles.metaBadgeIcon}
                />
              ) : null}
              {conversation.isMuted ? (
                <VolumeX
                  size={13}
                  color={theme.textTertiary}
                  strokeWidth={2}
                  style={styles.metaBadgeIcon}
                />
              ) : null}
            </View>

            <Text
              style={[
                styles.timestamp,
                {
                  color:
                    conversation.unreadCount > 0
                      ? theme.accent
                      : theme.textTertiary,
                  fontWeight: conversation.unreadCount > 0 ? '600' : '400',
                },
              ]}
            >
              {displayTimestamp}
            </Text>
          </View>

          <View style={styles.bottomLine}>
            <View style={styles.previewContainer}>{renderPreviewContent()}</View>

            {conversation.unreadCount > 0 ? (
              <View
                style={[
                  styles.unreadBadge,
                  {
                    backgroundColor: conversation.isMuted
                      ? theme.textTertiary
                      : theme.accent,
                  },
                ]}
              >
                <Text style={styles.unreadCountText}>
                  {conversation.unreadCount > 99
                    ? '99+'
                    : String(conversation.unreadCount)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 13,
    gap: Spacing.md,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  nameRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  name: {
    ...Typography.rowTitle,
    flexShrink: 1,
  },
  metaBadgeIcon: {
    marginTop: 1,
  },
  timestamp: {
    ...Typography.meta,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  previewContainer: {
    flex: 1,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  draftPrefix: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusIconWrap: {
    marginRight: 4,
  },
  mediaIcon: {
    marginRight: 4,
  },
  previewText: {
    ...Typography.subtitle,
    flex: 1,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: Radii.full,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadCountText: {
    ...Typography.badge,
    color: '#FFFFFF',
  },
  leftActions: {
    flexDirection: 'row',
  },
  rightActions: {
    flexDirection: 'row',
  },
  swipeAction: {
    width: 78,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  swipeActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
