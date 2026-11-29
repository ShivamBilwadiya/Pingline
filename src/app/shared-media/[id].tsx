import { useLocalSearchParams } from 'expo-router';
import { Image as ImageIcon } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { MediaImage } from '@/components/MediaImage';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { formatConversationTime } from '@/utils/formatTime';

export default function SharedMediaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();

  const [viewerUri, setViewerUri] = useState<string | null>(null);

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);
  const conversations = useMessagingStore((s) => s.conversations);
  const messagesByConversation = useMessagingStore(
    (s) => s.messagesByConversation
  );

  const contact = useMemo(
    () =>
      localContacts.find((c) => c.id === id) ??
      remoteContacts.find((c) => c.id === id),
    [localContacts, remoteContacts, id]
  );

  const conversation = useMemo(
    () => conversations.find((c) => c.contactId === id || c.id === id),
    [conversations, id]
  );

  const mediaMessages = useMemo(() => {
    if (id === 'all') {
      return Object.values(messagesByConversation)
        .flat()
        .filter((m) => Boolean(m.imageUri))
        .sort((a, b) => b.createdAt - a.createdAt);
    }
    if (!conversation) return [];
    return (messagesByConversation[conversation.id] ?? [])
      .filter((m) => Boolean(m.imageUri))
      .reverse();
  }, [id, conversation, messagesByConversation]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Shared Media"
        subtitle={
          contact
            ? `${contact.name} · ${mediaMessages.length} item${mediaMessages.length === 1 ? '' : 's'}`
            : `${mediaMessages.length} item${mediaMessages.length === 1 ? '' : 's'}`
        }
      />

      <FlatList
        data={mediaMessages}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={
          mediaMessages.length === 0 ? styles.emptyContent : styles.gridContent
        }
        columnWrapperStyle={mediaMessages.length > 0 ? styles.row : undefined}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => setViewerUri(item.imageUri!)}
            accessibilityRole="button"
            accessibilityLabel={`View shared image from ${formatConversationTime(item.createdAt)}`}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: theme.surfaceSecondary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <MediaImage
              uri={item.imageUri!}
              style={styles.thumb}
              compactFallback
            />
            <View style={styles.captionBar}>
              <Text style={styles.captionText} numberOfLines={1}>
                {formatConversationTime(item.createdAt)}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={ImageIcon}
            title="No shared media"
            description="Images attached in this conversation are copied to Pingline's document directory and will appear here."
          />
        }
      />

      <ImageViewerModal uri={viewerUri} onClose={() => setViewerUri(null)} />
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
  gridContent: {
    padding: Spacing.md,
    gap: 6,
  },
  row: {
    gap: 6,
  },
  tile: {
    flex: 1,
    maxWidth: '32.5%',
    aspectRatio: 1,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  captionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  captionText: {
    ...Typography.meta,
    fontSize: 10,
    color: '#FFFFFF',
  },
});
