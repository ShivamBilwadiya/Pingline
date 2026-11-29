import { RotateCcw } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HighlightText } from '@/components/HighlightText';
import { MediaImage } from '@/components/MediaImage';
import { MessageStatus } from '@/components/MessageStatus';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { triggerLightHaptic, triggerMediumHaptic } from '@/services/haptics';
import { Message } from '@/types/messaging';
import { formatMessageTime } from '@/utils/formatTime';

interface MessageBubbleProps {
  message: Message;
  repliedMessage?: Message;
  repliedSenderName?: string;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  highlightQuery?: string;
  isHighlighted?: boolean;
  onLongPress: (message: Message) => void;
  onRetry?: (message: Message) => void;
  onImagePress?: (uri: string) => void;
  onReplyPress?: (messageId: string) => void;
}

export function MessageBubble({
  message,
  repliedMessage,
  repliedSenderName,
  isFirstInGroup,
  isLastInGroup,
  highlightQuery,
  isHighlighted = false,
  onLongPress,
  onRetry,
  onImagePress,
  onReplyPress,
}: MessageBubbleProps) {
  const theme = useAppTheme();
  const isMe = message.sender === 'me';
  const isFailed = isMe && message.status === 'failed';

  const bubbleBg = isMe ? theme.bubbleOutgoing : theme.bubbleIncoming;
  const textColor = isMe ? theme.bubbleOutgoingText : theme.bubbleIncomingText;
  const metaColor = isMe ? theme.bubbleOutgoingMeta : theme.bubbleIncomingMeta;

  const cornerRadii = isMe
    ? {
        borderTopLeftRadius: Radii.lg,
        borderBottomLeftRadius: Radii.lg,
        borderTopRightRadius: isFirstInGroup ? Radii.lg : 6,
        borderBottomRightRadius: isLastInGroup ? 4 : 6,
      }
    : {
        borderTopRightRadius: Radii.lg,
        borderBottomRightRadius: Radii.lg,
        borderTopLeftRadius: isFirstInGroup ? Radii.lg : 6,
        borderBottomLeftRadius: isLastInGroup ? 4 : 6,
      };

  const replyBg = isMe
    ? 'rgba(255, 255, 255, 0.14)'
    : theme.surface;
  const replyBarColor = isMe ? '#FFFFFF' : theme.accent;

  return (
    <View
      style={[
        styles.wrapper,
        isMe ? styles.alignRight : styles.alignLeft,
        { marginBottom: isLastInGroup ? 10 : 3 },
      ]}
    >
      <Pressable
        onLongPress={() => {
          triggerMediumHaptic();
          onLongPress(message);
        }}
        delayLongPress={280}
        accessibilityRole="button"
        accessibilityLabel={`${isMe ? 'Your message' : 'Incoming message'}${
          message.text ? `: ${message.text}` : ': photo attachment'
        }`}
        style={({ pressed }) => [
          styles.bubble,
          cornerRadii,
          {
            backgroundColor: bubbleBg,
            opacity: pressed ? 0.9 : message.status === 'sending' ? 0.88 : 1,
          },
          isFailed
            ? {
                borderWidth: 1,
                borderColor: theme.danger,
              }
            : isHighlighted
              ? {
                  borderWidth: 1.5,
                  borderColor: isMe ? '#FFFFFF' : theme.accent,
                }
              : null,
          message.imageUri && !message.text ? styles.imageOnlyBubble : null,
        ]}
      >
        {repliedMessage ? (
          <Pressable
            onPress={() => onReplyPress?.(repliedMessage.id)}
            style={[
              styles.replyQuote,
              {
                backgroundColor: replyBg,
                borderLeftColor: replyBarColor,
              },
            ]}
          >
            <Text
              style={[
                styles.replyAuthor,
                { color: isMe ? '#FFFFFF' : theme.accent },
              ]}
              numberOfLines={1}
            >
              {repliedSenderName}
            </Text>
            <Text
              style={[styles.replySnippet, { color: metaColor }]}
              numberOfLines={1}
            >
              {repliedMessage.text
                ? repliedMessage.text
                : repliedMessage.imageUri
                  ? 'Photo'
                  : 'Message'}
            </Text>
          </Pressable>
        ) : null}

        {message.imageUri ? (
          <Pressable
            onPress={() => onImagePress?.(message.imageUri!)}
            onLongPress={() => {
              triggerMediumHaptic();
              onLongPress(message);
            }}
            delayLongPress={280}
            accessibilityLabel="View attached image"
            style={styles.imageWrapper}
          >
            <MediaImage uri={message.imageUri} style={styles.image} />
          </Pressable>
        ) : null}

        {message.text ? (
          <HighlightText
            text={message.text}
            query={highlightQuery}
            style={[styles.messageText, { color: textColor }]}
            highlightStyle={{
              backgroundColor: isMe
                ? 'rgba(255, 255, 255, 0.28)'
                : theme.accentMuted,
              color: isMe ? '#FFFFFF' : theme.accent,
              fontWeight: '600',
            }}
          />
        ) : null}

        <View
          style={[
            styles.metaRow,
            message.imageUri && !message.text ? styles.imageMetaPad : null,
          ]}
        >
          {message.isLocalDemo ? (
            <Text style={[styles.demoLabel, { color: metaColor }]}>
              Local demo
            </Text>
          ) : null}
          {message.editedAt ? (
            <Text style={[styles.editedLabel, { color: metaColor }]}>
              Edited
            </Text>
          ) : null}
          <Text style={[styles.timeText, { color: metaColor }]}>
            {formatMessageTime(message.createdAt)}
          </Text>
          {isMe ? (
            <View style={styles.tickWrap}>
              <MessageStatus
                status={message.status}
                color={metaColor}
                dangerColor="#FECACA"
                showLabel={message.status === 'sending' || isFailed}
              />
            </View>
          ) : null}
        </View>
      </Pressable>

      {isFailed && onRetry ? (
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            onRetry(message);
          }}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Retry sending failed message"
          style={({ pressed }) => [
            styles.retryChip,
            {
              backgroundColor: theme.dangerMuted,
              borderColor: theme.danger,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <RotateCcw size={12} color={theme.danger} strokeWidth={2.2} />
          <Text style={[styles.retryText, { color: theme.danger }]}>
            Not sent · Tap to retry
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: Spacing.md,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 6,
  },
  imageOnlyBubble: {
    paddingHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 6,
  },
  replyQuote: {
    borderLeftWidth: 2.5,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 6,
  },
  replyAuthor: {
    fontSize: 11,
    fontWeight: '600',
  },
  replySnippet: {
    fontSize: 12,
    marginTop: 1,
  },
  imageWrapper: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    marginBottom: 6,
  },
  image: {
    width: 224,
    height: 172,
    borderRadius: Radii.md,
  },
  messageText: {
    ...Typography.body,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 3,
  },
  imageMetaPad: {
    paddingHorizontal: 6,
  },
  demoLabel: {
    fontSize: 10,
    fontWeight: '500',
    marginRight: 2,
  },
  editedLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 11,
  },
  tickWrap: {
    marginLeft: 1,
  },
  retryChip: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  retryText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
