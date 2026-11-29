import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Copy,
  MessageSquare,
  MoreVertical,
  Pencil,
  Reply,
  RotateCcw,
  Search,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ActionSheetModal,
  type SheetAction,
} from '@/components/ActionSheetModal';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { MessageBubble } from '@/components/MessageBubble';
import { MessageInput } from '@/components/MessageInput';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
} from '@/services/haptics';
import {
  persistPickedImage,
  pickImageFromGallery,
} from '@/services/mediaService';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { Message } from '@/types/messaging';
import {
  formatDateDivider,
  formatLastSeen,
  isSameCalendarDay,
} from '@/utils/formatTime';

interface PreparedMessage {
  message: Message;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  dateDivider: string | null;
  showUnreadDivider: boolean;
}

export default function ChatScreen() {
  const { id, highlightMessageId } = useLocalSearchParams<{
    id: string;
    highlightMessageId?: string;
  }>();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const listRef = useRef<FlatList<PreparedMessage>>(null);

  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  // In-chat search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [activeMatchCursor, setActiveMatchCursor] = useState(0);
  const [focusedMessageId, setFocusedMessageId] = useState<string | null>(
    highlightMessageId ?? null
  );

  // Capture unread count on screen mount so the "Unread Messages" divider remains visible during this session
  const [initialUnreadCount] = useState<number>(() => {
    const conv = useMessagingStore
      .getState()
      .conversations.find((c) => c.id === id);
    return conv?.unreadCount ?? 0;
  });

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);

  const conversations = useMessagingStore((s) => s.conversations);
  const messagesByConversation = useMessagingStore(
    (s) => s.messagesByConversation
  );
  const draftsByConversation = useMessagingStore(
    (s) => s.draftsByConversation
  );
  const setActiveConversationId = useMessagingStore(
    (s) => s.setActiveConversationId
  );
  const setDraft = useMessagingStore((s) => s.setDraft);
  const markConversationRead = useMessagingStore((s) => s.markConversationRead);
  const sendMessage = useMessagingStore((s) => s.sendMessage);
  const editMessage = useMessagingStore((s) => s.editMessage);
  const retryMessage = useMessagingStore((s) => s.retryMessage);
  const deleteMessage = useMessagingStore((s) => s.deleteMessage);
  const clearConversationMessages = useMessagingStore(
    (s) => s.clearConversationMessages
  );
  const toggleMute = useMessagingStore((s) => s.toggleMute);

  const draft = id ? draftsByConversation[id] ?? '' : '';

  const conversation = useMemo(
    () => conversations.find((c) => c.id === id),
    [conversations, id]
  );
  const hasConversation = Boolean(conversation);

  const contact = useMemo(
    () =>
      localContacts.find((c) => c.id === conversation?.contactId) ??
      remoteContacts.find((c) => c.id === conversation?.contactId),
    [localContacts, remoteContacts, conversation?.contactId]
  );

  const messages = useMemo(
    () => (id ? messagesByConversation[id] ?? [] : []),
    [messagesByConversation, id]
  );

  const messageMap = useMemo(() => {
    const map = new Map<string, Message>();
    for (const m of messages) {
      map.set(m.id, m);
    }
    return map;
  }, [messages]);

  useEffect(() => {
    if (!id || !hasConversation) return;
    setActiveConversationId(id);
    void markConversationRead(id);

    return () => {
      if (useMessagingStore.getState().activeConversationId === id) {
        setActiveConversationId(null);
      }
    };
  }, [id, hasConversation, setActiveConversationId, markConversationRead]);

  useEffect(() => {
    if (id && hasConversation) {
      void markConversationRead(id);
    }
  }, [id, hasConversation, messages.length, markConversationRead]);

  useEffect(() => {
    if (!toastText) return;
    const timer = setTimeout(() => setToastText(null), 2200);
    return () => clearTimeout(timer);
  }, [toastText]);

  const firstUnreadMessageId = useMemo(() => {
    if (initialUnreadCount <= 0) return null;
    const incoming = messages.filter((m) => m.sender === 'them');
    if (incoming.length === 0) return null;
    const idx = Math.max(0, incoming.length - initialUnreadCount);
    return incoming[idx]?.id ?? null;
  }, [messages, initialUnreadCount]);

  const preparedReversed = useMemo<PreparedMessage[]>(() => {
    const items: PreparedMessage[] = messages.map((msg, idx) => {
      const prev = idx > 0 ? messages[idx - 1] : null;
      const next = idx < messages.length - 1 ? messages[idx + 1] : null;

      const sameDayAsPrev = prev
        ? isSameCalendarDay(prev.createdAt, msg.createdAt)
        : false;
      const sameDayAsNext = next
        ? isSameCalendarDay(msg.createdAt, next.createdAt)
        : false;

      const isFirstInGroup =
        !prev || prev.sender !== msg.sender || !sameDayAsPrev;
      const isLastInGroup =
        !next || next.sender !== msg.sender || !sameDayAsNext;

      const dateDivider = !sameDayAsPrev
        ? formatDateDivider(msg.createdAt)
        : null;

      return {
        message: msg,
        isFirstInGroup,
        isLastInGroup,
        dateDivider,
        showUnreadDivider: msg.id === firstUnreadMessageId,
      };
    });

    return items.reverse();
  }, [messages, firstUnreadMessageId]);

  const searchMatchIndices = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return [];
    const indices: number[] = [];
    preparedReversed.forEach((item, idx) => {
      if (item.message.text.toLowerCase().includes(q)) {
        indices.push(idx);
      }
    });
    return indices;
  }, [preparedReversed, inChatQuery]);

  const scrollToReversedIndex = (index: number, targetMsgId: string) => {
    if (index < 0 || index >= preparedReversed.length) return;
    setFocusedMessageId(targetMsgId);
    listRef.current?.scrollToIndex({
      index,
      animated: true,
      viewPosition: 0.5,
    });
  };

  // Handle initial jump from global message search
  useEffect(() => {
    if (!highlightMessageId || preparedReversed.length === 0) return;
    const targetIdx = preparedReversed.findIndex(
      (item) => item.message.id === highlightMessageId
    );
    if (targetIdx === -1) return;

    const timer = setTimeout(() => {
      setFocusedMessageId(highlightMessageId);
      listRef.current?.scrollToIndex({
        index: targetIdx,
        animated: true,
        viewPosition: 0.5,
      });
    }, 220);

    return () => clearTimeout(timer);
  }, [highlightMessageId, preparedReversed]);

  // Auto-clear highlight ring after a brief moment
  useEffect(() => {
    if (!focusedMessageId) return;
    const timer = setTimeout(() => setFocusedMessageId(null), 2400);
    return () => clearTimeout(timer);
  }, [focusedMessageId]);

  const handlePickImage = async () => {
    triggerLightHaptic();
    const outcome = await pickImageFromGallery({
      purpose:
        'Pingline needs access to your photo library so you can preview and attach images to this conversation.',
      allowsEditing: false,
    });

    if (outcome.status === 'selected') {
      setPendingImageUri(outcome.uri);
    } else if (outcome.status === 'error') {
      Alert.alert('Image Attachment', outcome.message);
    } else if (outcome.status === 'denied') {
      setToastText(outcome.message);
    }
  };

  const handleSubmit = async () => {
    if (!id) return;

    if (editingMessage) {
      const trimmedEdit = editDraft.trim();
      if (!trimmedEdit) {
        setToastText('Message cannot be empty');
        return;
      }
      const ok = await editMessage(id, editingMessage.id, trimmedEdit);
      if (ok) {
        triggerSuccessHaptic();
        setEditingMessage(null);
        setEditDraft('');
        setToastText('Message updated');
      }
      return;
    }

    const trimmed = draft.trim();
    if (!trimmed && !pendingImageUri) {
      setToastText('Enter a message or attach an image');
      return;
    }

    const tempUri = pendingImageUri;
    const replyId = replyToMessage?.id;
    setPendingImageUri(null);
    setReplyToMessage(null);
    triggerLightHaptic();

    let finalUri: string | undefined;
    let mediaPersisted = false;

    if (tempUri) {
      const persisted = await persistPickedImage(tempUri, 'chat');
      finalUri = persisted.uri;
      mediaPersisted = persisted.persisted;
    }

    await sendMessage(id, {
      text: trimmed,
      imageUri: finalUri,
      mediaPersisted,
      replyToId: replyId,
    });
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const handleCopyMessage = async (text: string) => {
    await Clipboard.setStringAsync(text);
    triggerSuccessHaptic();
    setToastText('Copied to clipboard');
  };

  const handleNavigateMatch = (direction: 'next' | 'prev') => {
    if (searchMatchIndices.length === 0) return;
    const total = searchMatchIndices.length;
    const nextCursor =
      direction === 'next'
        ? (activeMatchCursor + 1) % total
        : (activeMatchCursor - 1 + total) % total;

    setActiveMatchCursor(nextCursor);
    const listIdx = searchMatchIndices[nextCursor];
    const msg = preparedReversed[listIdx]?.message;
    if (msg) {
      scrollToReversedIndex(listIdx, msg.id);
    }
  };

  if (!conversation || !contact) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + Spacing.sm,
              backgroundColor: theme.surface,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.backBtn}
          >
            <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
          </Pressable>
          <Text style={[styles.headerName, { color: theme.text }]}>
            Conversation
          </Text>
        </View>
        <EmptyState
          icon={MessageSquare}
          title="Conversation unavailable"
          description="This conversation may have been deleted."
          actionLabel="Back to Chats"
          onAction={() => router.replace('/(tabs)')}
        />
      </View>
    );
  }

  const messageActions: SheetAction[] = selectedMessage
    ? [
        {
          id: 'reply',
          label: 'Reply',
          icon: Reply,
          onPress: () => {
            setEditingMessage(null);
            setReplyToMessage(selectedMessage);
          },
        },
        ...(selectedMessage.sender === 'me' &&
        selectedMessage.status !== 'sending' &&
        selectedMessage.text.length > 0
          ? [
              {
                id: 'edit',
                label: 'Edit Message',
                icon: Pencil,
                onPress: () => {
                  setReplyToMessage(null);
                  setPendingImageUri(null);
                  setEditingMessage(selectedMessage);
                  setEditDraft(selectedMessage.text);
                },
              },
            ]
          : []),
        ...(selectedMessage.status === 'failed'
          ? [
              {
                id: 'retry',
                label: 'Retry Sending Message',
                icon: RotateCcw,
                onPress: () => {
                  if (id) void retryMessage(id, selectedMessage.id);
                },
              },
            ]
          : []),
        ...(selectedMessage.text
          ? [
              {
                id: 'copy',
                label: 'Copy Message Text',
                icon: Copy,
                onPress: () => void handleCopyMessage(selectedMessage.text),
              },
            ]
          : []),
        {
          id: 'delete',
          label: 'Delete Message',
          icon: Trash2,
          destructive: true,
          onPress: () => {
            Alert.alert(
              'Delete Message',
              'Remove this message from this device?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: () => {
                    if (id) {
                      void deleteMessage(id, selectedMessage.id);
                      setToastText('Message deleted');
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    : [];

  const chatMenuActions: SheetAction[] = [
    {
      id: 'search',
      label: 'Search in Conversation',
      icon: Search,
      onPress: () => {
        setSearchOpen(true);
        setActiveMatchCursor(0);
      },
    },
    {
      id: 'contact',
      label: 'View Contact Details',
      icon: User,
      onPress: () => router.push(`/contact/${contact.id}`),
    },
    {
      id: 'mute',
      label: conversation.isMuted
        ? 'Unmute Notifications'
        : 'Mute Notifications',
      icon: conversation.isMuted ? Volume2 : VolumeX,
      onPress: () => {
        if (id) void toggleMute(id);
      },
    },
    {
      id: 'clear',
      label: 'Clear Messages',
      icon: Trash2,
      destructive: true,
      onPress: () => {
        Alert.alert(
          'Clear Messages',
          `Remove all messages with ${contact.name} from this device?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Clear',
              style: 'destructive',
              onPress: () => {
                if (id) void clearConversationMessages(id);
              },
            },
          ]
        );
      },
    },
  ];

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Top Chat Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.sm,
            backgroundColor: theme.surface,
            borderBottomColor: theme.border,
          },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back to chats"
          style={({ pressed }) => [
            styles.backBtn,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </Pressable>

        <Pressable
          onPress={() => router.push(`/contact/${contact.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`View ${contact.name} profile`}
          style={({ pressed }) => [
            styles.contactHeaderBtn,
            { opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Avatar
            name={contact.name}
            uri={contact.avatarUri}
            tone={contact.avatarTone}
            size={36}
            isOnline={contact.isOnline}
            ringColor={theme.surface}
          />
          <View style={styles.headerTextBlock}>
            <Text
              style={[styles.headerName, { color: theme.text }]}
              numberOfLines={1}
            >
              {contact.name}
            </Text>
            <Text
              style={[
                styles.headerStatus,
                {
                  color: contact.isOnline
                    ? theme.online
                    : theme.textSecondary,
                },
              ]}
              numberOfLines={1}
            >
              {formatLastSeen(contact.lastSeenAt, contact.isOnline)}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setSearchOpen((prev) => {
              const next = !prev;
              if (!next) {
                setInChatQuery('');
                setActiveMatchCursor(0);
              }
              return next;
            });
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Search messages in conversation"
          style={({ pressed }) => [
            styles.menuBtn,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Search
            size={19}
            color={searchOpen ? theme.accent : theme.text}
            strokeWidth={2}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setMenuOpen(true);
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Conversation options"
          style={({ pressed }) => [
            styles.menuBtn,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <MoreVertical size={20} color={theme.text} strokeWidth={2} />
        </Pressable>
      </View>

      {/* In-Chat Search Bar */}
      {searchOpen ? (
        <View
          style={[
            styles.inChatSearchBar,
            {
              backgroundColor: theme.surface,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <View
            style={[
              styles.inChatSearchInputWrap,
              {
                backgroundColor: theme.surfaceSecondary,
                borderColor: theme.borderSubtle,
              },
            ]}
          >
            <Search size={15} color={theme.textTertiary} strokeWidth={2} />
            <TextInput
              value={inChatQuery}
              onChangeText={(val) => {
                setInChatQuery(val);
                setActiveMatchCursor(0);
              }}
              placeholder="Search in conversation"
              placeholderTextColor={theme.textTertiary}
              style={[styles.inChatSearchInput, { color: theme.text }]}
              autoFocus
              returnKeyType="search"
              onSubmitEditing={() => {
                if (searchMatchIndices.length > 0) {
                  const idx = searchMatchIndices[0];
                  const msg = preparedReversed[idx]?.message;
                  if (msg) scrollToReversedIndex(idx, msg.id);
                }
              }}
            />
            {inChatQuery.trim().length > 0 ? (
              <Text
                style={[styles.matchCountText, { color: theme.textSecondary }]}
              >
                {searchMatchIndices.length === 0
                  ? '0 results'
                  : `${Math.min(activeMatchCursor + 1, searchMatchIndices.length)}/${searchMatchIndices.length}`}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={() => handleNavigateMatch('next')}
            disabled={searchMatchIndices.length === 0}
            hitSlop={6}
            accessibilityLabel="Previous older match"
            style={[
              styles.navMatchBtn,
              { opacity: searchMatchIndices.length > 0 ? 1 : 0.35 },
            ]}
          >
            <ChevronUp size={18} color={theme.text} strokeWidth={2} />
          </Pressable>

          <Pressable
            onPress={() => handleNavigateMatch('prev')}
            disabled={searchMatchIndices.length === 0}
            hitSlop={6}
            accessibilityLabel="Next newer match"
            style={[
              styles.navMatchBtn,
              { opacity: searchMatchIndices.length > 0 ? 1 : 0.35 },
            ]}
          >
            <ChevronDown size={18} color={theme.text} strokeWidth={2} />
          </Pressable>

          <Pressable
            onPress={() => {
              setSearchOpen(false);
              setInChatQuery('');
              setActiveMatchCursor(0);
            }}
            hitSlop={6}
            accessibilityLabel="Close search"
            style={styles.navMatchBtn}
          >
            <X size={18} color={theme.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>
      ) : null}

      {/* Message List */}
      <View style={styles.listArea}>
        {messages.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={`Message ${contact.name}`}
            description="Messages are stored locally on this device. Send a message below to start the conversation."
          />
        ) : (
          <FlatList
            ref={listRef}
            data={preparedReversed}
            keyExtractor={(item) => item.message.id}
            inverted
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.messagesListContent}
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                listRef.current?.scrollToIndex({
                  index: Math.min(info.index, preparedReversed.length - 1),
                  animated: true,
                  viewPosition: 0.5,
                });
              }, 120);
            }}
            renderItem={({ item }) => {
              const repliedMsg = item.message.replyToId
                ? messageMap.get(item.message.replyToId)
                : undefined;

              const repliedSenderName = repliedMsg
                ? repliedMsg.sender === 'me'
                  ? 'You'
                  : contact.name
                : undefined;

              return (
                <View>
                  {item.dateDivider ? (
                    <View style={styles.dateDividerWrap}>
                      <View
                        style={[
                          styles.dateDividerPill,
                          {
                            backgroundColor: theme.surfaceSecondary,
                            borderColor: theme.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dateDividerText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {item.dateDivider}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {item.showUnreadDivider ? (
                    <View style={styles.unreadDividerWrap}>
                      <View
                        style={[
                          styles.unreadLine,
                          { backgroundColor: theme.border },
                        ]}
                      />
                      <Text
                        style={[
                          styles.unreadDividerText,
                          { color: theme.accent },
                        ]}
                      >
                        Unread Messages
                      </Text>
                      <View
                        style={[
                          styles.unreadLine,
                          { backgroundColor: theme.border },
                        ]}
                      />
                    </View>
                  ) : null}

                  <MessageBubble
                    message={item.message}
                    repliedMessage={repliedMsg}
                    repliedSenderName={repliedSenderName}
                    isFirstInGroup={item.isFirstInGroup}
                    isLastInGroup={item.isLastInGroup}
                    highlightQuery={inChatQuery}
                    isHighlighted={focusedMessageId === item.message.id}
                    onLongPress={(msg) => setSelectedMessage(msg)}
                    onRetry={(msg) => {
                      if (id) void retryMessage(id, msg.id);
                    }}
                    onImagePress={(uri) => setViewerUri(uri)}
                    onReplyPress={(targetId) => {
                      const idx = preparedReversed.findIndex(
                        (p) => p.message.id === targetId
                      );
                      if (idx !== -1) {
                        scrollToReversedIndex(idx, targetId);
                      }
                    }}
                  />
                </View>
              );
            }}
          />
        )}

        {toastText ? (
          <View
            pointerEvents="none"
            style={[
              styles.toast,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.toastText, { color: theme.text }]}>
              {toastText}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Input Composer */}
      <MessageInput
        text={editingMessage ? editDraft : draft}
        onChangeText={(value) => {
          if (editingMessage) {
            setEditDraft(value);
          } else if (id) {
            setDraft(id, value);
          }
        }}
        pendingImageUri={pendingImageUri}
        onClearImage={() => setPendingImageUri(null)}
        onPickImage={() => void handlePickImage()}
        onSend={() => void handleSubmit()}
        replyTarget={
          replyToMessage
            ? {
                message: replyToMessage,
                senderName:
                  replyToMessage.sender === 'me' ? 'You' : contact.name,
              }
            : null
        }
        onCancelReply={() => setReplyToMessage(null)}
        editingMessage={editingMessage}
        onCancelEdit={() => {
          setEditingMessage(null);
          setEditDraft('');
        }}
      />

      <ActionSheetModal
        visible={Boolean(selectedMessage)}
        title="Message"
        subtitle={
          selectedMessage?.text
            ? selectedMessage.text
            : selectedMessage?.imageUri
              ? 'Image attachment'
              : undefined
        }
        actions={messageActions}
        onClose={() => setSelectedMessage(null)}
      />

      <ActionSheetModal
        visible={menuOpen}
        title={contact.name}
        subtitle={`@${contact.username}`}
        actions={chatMenuActions}
        onClose={() => setMenuOpen(false)}
      />

      <ImageViewerModal uri={viewerUri} onClose={() => setViewerUri(null)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactHeaderBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  headerTextBlock: {
    flex: 1,
  },
  headerName: {
    ...Typography.rowTitle,
    fontSize: 16,
  },
  headerStatus: {
    ...Typography.meta,
    marginTop: 1,
  },
  menuBtn: {
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inChatSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  inChatSearchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.sm + 2,
    gap: Spacing.xs + 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inChatSearchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  matchCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  navMatchBtn: {
    width: 30,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listArea: {
    flex: 1,
    position: 'relative',
  },
  messagesListContent: {
    paddingVertical: Spacing.md,
  },
  dateDividerWrap: {
    alignItems: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  dateDividerPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dateDividerText: {
    fontSize: 12,
    fontWeight: '500',
  },
  unreadDividerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginVertical: Spacing.sm,
  },
  unreadLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  unreadDividerText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  toast: {
    position: 'absolute',
    bottom: Spacing.md,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
