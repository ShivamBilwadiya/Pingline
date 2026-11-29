import { useRouter } from 'expo-router';
import {
  Archive,
  ArchiveRestore,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';

import {
  ActionSheetModal,
  type SheetAction,
} from '@/components/ActionSheetModal';
import { ConversationRow } from '@/components/ConversationRow';
import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { Contact, Conversation, Message } from '@/types/messaging';

interface ArchivedItem {
  conversation: Conversation;
  contact: Contact;
  lastMessage?: Message;
  draftText?: string;
}

export default function ArchivedScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [selected, setSelected] = useState<ArchivedItem | null>(null);

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);
  const conversations = useMessagingStore((s) => s.conversations);
  const messagesByConversation = useMessagingStore(
    (s) => s.messagesByConversation
  );
  const draftsByConversation = useMessagingStore(
    (s) => s.draftsByConversation
  );
  const markConversationRead = useMessagingStore((s) => s.markConversationRead);
  const togglePin = useMessagingStore((s) => s.togglePin);
  const toggleArchive = useMessagingStore((s) => s.toggleArchive);
  const deleteConversation = useMessagingStore((s) => s.deleteConversation);

  const showPreviews = useSettingsStore(
    (s) => s.settings.notifications.showPreviews
  );

  const archivedList = useMemo(() => {
    const contactMap = new Map<string, Contact>();
    for (const c of [...remoteContacts, ...localContacts]) {
      contactMap.set(c.id, c);
    }

    const items: ArchivedItem[] = [];
    for (const conv of conversations) {
      if (!conv.isArchived) continue;
      const contact = contactMap.get(conv.contactId);
      if (!contact) continue;
      const msgs = messagesByConversation[conv.id] ?? [];
      items.push({
        conversation: conv,
        contact,
        lastMessage: msgs[msgs.length - 1],
        draftText: draftsByConversation[conv.id],
      });
    }

    items.sort((a, b) => b.conversation.updatedAt - a.conversation.updatedAt);
    return items;
  }, [
    localContacts,
    remoteContacts,
    conversations,
    messagesByConversation,
    draftsByConversation,
  ]);

  const confirmDelete = (convId: string, name: string) => {
    Alert.alert(
      'Delete Conversation',
      `Delete your conversation with ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deleteConversation(convId),
        },
      ]
    );
  };

  const sheetActions: SheetAction[] = selected
    ? [
        {
          id: 'unarchive',
          label: 'Unarchive Conversation',
          icon: ArchiveRestore,
          onPress: () => void toggleArchive(selected.conversation.id),
        },
        {
          id: 'delete',
          label: 'Delete Conversation',
          icon: Trash2,
          destructive: true,
          onPress: () =>
            confirmDelete(selected.conversation.id, selected.contact.name),
        },
      ]
    : [];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Archived"
        subtitle={
          archivedList.length > 0
            ? `${archivedList.length} conversation${archivedList.length === 1 ? '' : 's'}`
            : undefined
        }
      />

      <FlatList
        data={archivedList}
        keyExtractor={(item) => item.conversation.id}
        contentContainerStyle={
          archivedList.length === 0 ? styles.emptyContent : undefined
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
            onLongPress={() => setSelected(item)}
            onTogglePin={() => void togglePin(item.conversation.id)}
            onToggleArchive={() => void toggleArchive(item.conversation.id)}
            onDelete={() =>
              confirmDelete(item.conversation.id, item.contact.name)
            }
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={Archive}
            title="No archived conversations"
            description="Swipe left on any conversation in Chats to archive it."
          />
        }
      />

      <ActionSheetModal
        visible={Boolean(selected)}
        title={selected?.contact.name}
        actions={sheetActions}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContent: {
    flexGrow: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 78,
  },
});
