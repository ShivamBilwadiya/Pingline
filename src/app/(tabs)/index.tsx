import { useRouter } from 'expo-router';
import {
  Archive,
  CheckCheck,
  ChevronRight,
  MailOpen,
  MessageSquare,
  Pin,
  PinOff,
  Search,
  SquarePen,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ActionSheetModal,
  type SheetAction,
} from '@/components/ActionSheetModal';
import { Avatar } from '@/components/Avatar';
import { ConversationRow } from '@/components/ConversationRow';
import { EmptyState } from '@/components/EmptyState';
import { HighlightText } from '@/components/HighlightText';
import { SearchBar } from '@/components/SearchBar';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { triggerLightHaptic } from '@/services/haptics';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { Contact, Conversation, Message } from '@/types/messaging';
import { formatConversationTime } from '@/utils/formatTime';

interface EnrichedConversation {
  conversation: Conversation;
  contact: Contact;
  lastMessage?: Message;
  draftText?: string;
}

type SearchRowItem =
  | { kind: 'section'; id: string; title: string }
  | { kind: 'conversation'; id: string; data: EnrichedConversation }
  | {
      kind: 'message';
      id: string;
      conversationId: string;
      contact: Contact;
      message: Message;
    };

export default function ChatsScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<EnrichedConversation | null>(
    null
  );

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);

  const conversations = useMessagingStore((s) => s.conversations);
  const messagesByConversation = useMessagingStore(
    (s) => s.messagesByConversation
  );
  const draftsByConversation = useMessagingStore(
    (s) => s.draftsByConversation
  );
  const storageError = useMessagingStore((s) => s.storageError);
  const clearStorageError = useMessagingStore((s) => s.clearStorageError);
  const markConversationRead = useMessagingStore((s) => s.markConversationRead);
  const toggleUnread = useMessagingStore((s) => s.toggleUnread);
  const togglePin = useMessagingStore((s) => s.togglePin);
  const toggleArchive = useMessagingStore((s) => s.toggleArchive);
  const toggleMute = useMessagingStore((s) => s.toggleMute);
  const deleteConversation = useMessagingStore((s) => s.deleteConversation);

  const profile = useProfileStore((s) => s.profile);
  const showPreviews = useSettingsStore(
    (s) => s.settings.notifications.showPreviews
  );

  const contactMap = useMemo(() => {
    const map = new Map<string, Contact>();
    for (const contact of remoteContacts) {
      map.set(contact.id, contact);
    }
    for (const contact of localContacts) {
      map.set(contact.id, contact);
    }
    return map;
  }, [localContacts, remoteContacts]);

  const archivedCount = useMemo(
    () => conversations.filter((c) => c.isArchived).length,
    [conversations]
  );

  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  const activeConversations = useMemo(() => {
    const list: EnrichedConversation[] = [];
    for (const conv of conversations) {
      if (conv.isArchived) continue;
      const contact = contactMap.get(conv.contactId);
      if (!contact) continue;
      const msgs = messagesByConversation[conv.id] ?? [];
      list.push({
        conversation: conv,
        contact,
        lastMessage: msgs[msgs.length - 1],
        draftText: draftsByConversation[conv.id],
      });
    }

    list.sort((a, b) => {
      if (a.conversation.isPinned !== b.conversation.isPinned) {
        return a.conversation.isPinned ? -1 : 1;
      }
      return b.conversation.updatedAt - a.conversation.updatedAt;
    });

    return list;
  }, [conversations, contactMap, messagesByConversation, draftsByConversation]);

  const searchResults = useMemo<SearchRowItem[]>(() => {
    if (!isSearching) return [];
    const q = trimmedQuery.toLowerCase();

    const matchingConvs: EnrichedConversation[] = [];
    const matchingMessages: {
      conversationId: string;
      contact: Contact;
      message: Message;
    }[] = [];

    for (const conv of conversations) {
      const contact = contactMap.get(conv.contactId);
      if (!contact) continue;

      const msgs = messagesByConversation[conv.id] ?? [];
      const draftText = draftsByConversation[conv.id];

      if (
        contact.name.toLowerCase().includes(q) ||
        contact.username.toLowerCase().includes(q)
      ) {
        matchingConvs.push({
          conversation: conv,
          contact,
          lastMessage: msgs[msgs.length - 1],
          draftText,
        });
      }

      for (const m of msgs) {
        if (m.text.toLowerCase().includes(q)) {
          matchingMessages.push({
            conversationId: conv.id,
            contact,
            message: m,
          });
        }
      }
    }

    matchingMessages.sort((a, b) => b.message.createdAt - a.message.createdAt);

    const rows: SearchRowItem[] = [];
    if (matchingConvs.length > 0) {
      rows.push({
        kind: 'section',
        id: 'sec-convs',
        title: `CONVERSATIONS (${matchingConvs.length})`,
      });
      for (const item of matchingConvs) {
        rows.push({
          kind: 'conversation',
          id: `conv-${item.conversation.id}`,
          data: item,
        });
      }
    }

    if (matchingMessages.length > 0) {
      rows.push({
        kind: 'section',
        id: 'sec-msgs',
        title: `MESSAGES (${matchingMessages.length})`,
      });
      for (const hit of matchingMessages) {
        rows.push({
          kind: 'message',
          id: `msg-${hit.message.id}`,
          conversationId: hit.conversationId,
          contact: hit.contact,
          message: hit.message,
        });
      }
    }

    return rows;
  }, [
    isSearching,
    trimmedQuery,
    conversations,
    contactMap,
    messagesByConversation,
    draftsByConversation,
  ]);

  const confirmDelete = (convId: string, contactName: string) => {
    Alert.alert(
      'Delete Conversation',
      `Delete your conversation with ${contactName}? All messages and media in this thread will be removed from this device.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteConversation(convId);
          },
        },
      ]
    );
  };

  const sheetActions: SheetAction[] = selectedItem
    ? [
        {
          id: 'pin',
          label: selectedItem.conversation.isPinned
            ? 'Unpin Conversation'
            : 'Pin Conversation',
          icon: selectedItem.conversation.isPinned ? PinOff : Pin,
          onPress: () => void togglePin(selectedItem.conversation.id),
        },
        {
          id: 'read',
          label:
            selectedItem.conversation.unreadCount > 0
              ? 'Mark as Read'
              : 'Mark as Unread',
          icon:
            selectedItem.conversation.unreadCount > 0 ? CheckCheck : MailOpen,
          onPress: () => void toggleUnread(selectedItem.conversation.id),
        },
        {
          id: 'mute',
          label: selectedItem.conversation.isMuted
            ? 'Unmute Notifications'
            : 'Mute Notifications',
          icon: selectedItem.conversation.isMuted ? Volume2 : VolumeX,
          onPress: () => void toggleMute(selectedItem.conversation.id),
        },
        {
          id: 'archive',
          label: 'Archive Conversation',
          icon: Archive,
          onPress: () => void toggleArchive(selectedItem.conversation.id),
        },
        {
          id: 'delete',
          label: 'Delete Conversation',
          icon: Trash2,
          destructive: true,
          onPress: () =>
            confirmDelete(
              selectedItem.conversation.id,
              selectedItem.contact.name
            ),
        },
      ]
    : [];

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
        <View style={styles.titleRow}>
          <Text style={[styles.appTitle, { color: theme.text }]}>Pingline</Text>

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              router.push('/profile');
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Open your profile"
            style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}
          >
            <Avatar
              name={profile.displayName}
              uri={profile.avatarUri}
              size={34}
            />
          </Pressable>
        </View>

        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search conversations and messages"
        />
      </View>

      {storageError ? (
        <Pressable
          onPress={clearStorageError}
          style={[
            styles.errorBanner,
            {
              backgroundColor: theme.dangerMuted,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <Text style={[styles.errorText, { color: theme.danger }]}>
            Storage notice: {storageError}. Tap to dismiss.
          </Text>
        </Pressable>
      ) : null}

      {isSearching ? (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={
            searchResults.length === 0
              ? styles.emptyListContent
              : styles.listContent
          }
          renderItem={({ item }) => {
            if (item.kind === 'section') {
              return (
                <View
                  style={[
                    styles.searchSectionHeader,
                    { backgroundColor: theme.surface },
                  ]}
                >
                  <Text
                    style={[
                      styles.searchSectionTitle,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {item.title}
                  </Text>
                </View>
              );
            }

            if (item.kind === 'conversation') {
              const convItem = item.data;
              return (
                <ConversationRow
                  conversation={convItem.conversation}
                  contact={convItem.contact}
                  lastMessage={convItem.lastMessage}
                  draftText={convItem.draftText}
                  showPreviews={showPreviews}
                  onPress={() => {
                    void markConversationRead(convItem.conversation.id);
                    router.push(`/chat/${convItem.conversation.id}`);
                  }}
                  onLongPress={() => setSelectedItem(convItem)}
                  onTogglePin={() => void togglePin(convItem.conversation.id)}
                  onToggleArchive={() =>
                    void toggleArchive(convItem.conversation.id)
                  }
                  onDelete={() =>
                    confirmDelete(
                      convItem.conversation.id,
                      convItem.contact.name
                    )
                  }
                />
              );
            }

            return (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  void markConversationRead(item.conversationId);
                  router.push({
                    pathname: '/chat/[id]',
                    params: {
                      id: item.conversationId,
                      highlightMessageId: item.message.id,
                    },
                  });
                }}
                accessibilityRole="button"
                accessibilityLabel={`Open message from ${item.contact.name}: ${item.message.text}`}
                style={({ pressed }) => [
                  styles.searchMessageRow,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceSecondary
                      : theme.background,
                    borderBottomColor: theme.borderSubtle,
                  },
                ]}
              >
                <Avatar
                  name={item.contact.name}
                  uri={item.contact.avatarUri}
                  tone={item.contact.avatarTone}
                  size={42}
                  isOnline={item.contact.isOnline}
                  ringColor={theme.background}
                />
                <View style={styles.searchMessageContent}>
                  <View style={styles.searchMessageTop}>
                    <Text
                      style={[styles.searchMessageContact, { color: theme.text }]}
                      numberOfLines={1}
                    >
                      {item.contact.name}
                    </Text>
                    <Text
                      style={[
                        styles.searchMessageTime,
                        { color: theme.textTertiary },
                      ]}
                    >
                      {formatConversationTime(item.message.createdAt)}
                    </Text>
                  </View>
                  <HighlightText
                    text={item.message.text}
                    query={trimmedQuery}
                    numberOfLines={2}
                    style={[
                      styles.searchMessageSnippet,
                      { color: theme.textSecondary },
                    ]}
                    highlightStyle={{
                      color: theme.accent,
                      backgroundColor: theme.accentMuted,
                      fontWeight: '600',
                    }}
                  />
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={Search}
              title="No results found"
              description={`No conversations or messages matched "${trimmedQuery}".`}
              actionLabel="Clear search"
              onAction={() => setSearchQuery('')}
            />
          }
        />
      ) : (
        <FlatList
          data={activeConversations}
          keyExtractor={(item) => item.conversation.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={
            activeConversations.length === 0
              ? styles.emptyListContent
              : styles.listContent
          }
          ListHeaderComponent={
            archivedCount > 0 ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  router.push('/archived');
                }}
                accessibilityRole="button"
                accessibilityLabel={`Open ${archivedCount} archived conversations`}
                style={({ pressed }) => [
                  styles.archivedBanner,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceSecondary
                      : theme.background,
                    borderBottomColor: theme.borderSubtle,
                  },
                ]}
              >
                <View
                  style={[
                    styles.archivedIconBox,
                    { backgroundColor: theme.surfaceSecondary },
                  ]}
                >
                  <Archive
                    size={17}
                    color={theme.textSecondary}
                    strokeWidth={2}
                  />
                </View>
                <Text style={[styles.archivedLabel, { color: theme.text }]}>
                  Archived
                </Text>
                <View style={styles.archivedRight}>
                  <Text
                    style={[
                      styles.archivedCount,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {archivedCount}
                  </Text>
                  <ChevronRight
                    size={16}
                    color={theme.textTertiary}
                    strokeWidth={2}
                  />
                </View>
              </Pressable>
            ) : undefined
          }
          ItemSeparatorComponent={() => (
            <View
              style={[
                styles.separator,
                { backgroundColor: theme.borderSubtle },
              ]}
            />
          )}
          renderItem={({ item }) => (
            <ConversationRow
              conversation={item.conversation}
              contact={item.contact}
              lastMessage={item.lastMessage}
              draftText={item.draftText}
              showPreviews={showPreviews}
              onPress={() => {
                void markConversationRead(item.conversation.id);
                router.push(`/chat/${item.conversation.id}`);
              }}
              onLongPress={() => setSelectedItem(item)}
              onTogglePin={() => void togglePin(item.conversation.id)}
              onToggleArchive={() => void toggleArchive(item.conversation.id)}
              onDelete={() =>
                confirmDelete(item.conversation.id, item.contact.name)
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={MessageSquare}
              title="No conversations yet"
              description={
                archivedCount > 0
                  ? 'All active conversations are archived. Start a new chat or open Archived above.'
                  : 'Start a conversation with a contact to begin messaging.'
              }
              actionLabel="New Conversation"
              onAction={() => router.push('/new-chat')}
            />
          }
        />
      )}

      <Pressable
        onPress={() => {
          triggerLightHaptic();
          router.push('/new-chat');
        }}
        accessibilityRole="button"
        accessibilityLabel="Start new conversation"
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: theme.accent,
            opacity: pressed ? 0.88 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
        ]}
      >
        <SquarePen size={22} color="#FFFFFF" strokeWidth={2} />
      </Pressable>

      <ActionSheetModal
        visible={Boolean(selectedItem)}
        title={selectedItem?.contact.name}
        subtitle={
          selectedItem ? `@${selectedItem.contact.username}` : undefined
        }
        actions={sheetActions}
        onClose={() => setSelectedItem(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appTitle: {
    ...Typography.headerTitle,
    fontSize: 23,
  },
  errorBanner: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 92,
  },
  emptyListContent: {
    flexGrow: 1,
    paddingBottom: 92,
  },
  archivedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    gap: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  archivedIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archivedLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  archivedRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  archivedCount: {
    fontSize: 14,
    fontWeight: '500',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 78,
  },
  searchSectionHeader: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  searchSectionTitle: {
    ...Typography.sectionLabel,
    fontSize: 11,
  },
  searchMessageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    gap: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchMessageContent: {
    flex: 1,
    gap: 3,
  },
  searchMessageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  searchMessageContact: {
    ...Typography.rowTitle,
    fontSize: 15,
    flex: 1,
  },
  searchMessageTime: {
    ...Typography.meta,
  },
  searchMessageSnippet: {
    ...Typography.subtitle,
    fontSize: 13,
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: Spacing.lg,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
  },
});
