import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  MessageSquare,
  Pin,
  PinOff,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { MediaImage } from '@/components/MediaImage';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { triggerLightHaptic } from '@/services/haptics';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { formatLastSeen } from '@/utils/formatTime';

export default function ContactDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useAppTheme();
  const router = useRouter();

  const [viewerUri, setViewerUri] = useState<string | null>(null);

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);

  const conversations = useMessagingStore((s) => s.conversations);
  const messagesByConversation = useMessagingStore(
    (s) => s.messagesByConversation
  );
  const getOrCreateConversation = useMessagingStore(
    (s) => s.getOrCreateConversation
  );
  const toggleMute = useMessagingStore((s) => s.toggleMute);
  const togglePin = useMessagingStore((s) => s.togglePin);
  const toggleArchive = useMessagingStore((s) => s.toggleArchive);
  const deleteConversation = useMessagingStore((s) => s.deleteConversation);

  const contact = useMemo(
    () =>
      localContacts.find((c) => c.id === id) ??
      remoteContacts.find((c) => c.id === id),
    [localContacts, remoteContacts, id]
  );

  const conversation = useMemo(
    () => conversations.find((c) => c.contactId === id),
    [conversations, id]
  );

  const sharedMedia = useMemo(() => {
    if (!conversation) return [];
    const msgs = messagesByConversation[conversation.id] ?? [];
    return msgs.filter((m) => Boolean(m.imageUri)).reverse();
  }, [conversation, messagesByConversation]);

  if (!contact) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ScreenHeader title="Contact" />
        <EmptyState
          icon={User}
          title="Contact not found"
          description="This contact is not available on this device."
        />
      </View>
    );
  }

  const handleOpenChat = async () => {
    triggerLightHaptic();
    const convId = await getOrCreateConversation(contact.id);
    router.push(`/chat/${convId}`);
  };

  const handleDeleteConversation = () => {
    if (!conversation) return;
    triggerLightHaptic();
    Alert.alert(
      'Delete Conversation',
      `Delete your entire conversation history with ${contact.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void deleteConversation(conversation.id).then(() => {
              router.replace('/(tabs)');
            });
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Contact Info" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Avatar
            name={contact.name}
            uri={contact.avatarUri}
            tone={contact.avatarTone}
            size={88}
            isOnline={contact.isOnline}
            ringColor={theme.background}
          />
          <Text style={[styles.name, { color: theme.text }]}>
            {contact.name}
          </Text>
          <Text style={[styles.username, { color: theme.textSecondary }]}>
            @{contact.username}
          </Text>
          <View style={styles.badgeRow}>
            <Text
              style={[
                styles.statusText,
                {
                  color: contact.isOnline ? theme.online : theme.textTertiary,
                },
              ]}
            >
              {formatLastSeen(contact.lastSeenAt, contact.isOnline)}
            </Text>
            <View
              style={[
                styles.sourcePill,
                {
                  backgroundColor:
                    contact.source === 'remote'
                      ? theme.accentMuted
                      : theme.surfaceSecondary,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.sourcePillText,
                  {
                    color:
                      contact.source === 'remote'
                        ? theme.accent
                        : theme.textSecondary,
                  },
                ]}
              >
                {contact.source === 'remote'
                  ? 'Remote Directory'
                  : 'Local Demo Contact'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.quickActions}>
          <Pressable
            onPress={() => void handleOpenChat()}
            style={({ pressed }) => [
              styles.quickActionBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <MessageSquare size={20} color={theme.accent} strokeWidth={1.9} />
            <Text style={[styles.quickActionLabel, { color: theme.text }]}>
              Message
            </Text>
          </Pressable>

          {conversation ? (
            <>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  void toggleMute(conversation.id);
                }}
                style={({ pressed }) => [
                  styles.quickActionBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                {conversation.isMuted ? (
                  <Volume2 size={20} color={theme.accent} strokeWidth={1.9} />
                ) : (
                  <VolumeX
                    size={20}
                    color={theme.textSecondary}
                    strokeWidth={1.9}
                  />
                )}
                <Text style={[styles.quickActionLabel, { color: theme.text }]}>
                  {conversation.isMuted ? 'Unmute' : 'Mute'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  void togglePin(conversation.id);
                }}
                style={({ pressed }) => [
                  styles.quickActionBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                {conversation.isPinned ? (
                  <PinOff size={20} color={theme.accent} strokeWidth={1.9} />
                ) : (
                  <Pin
                    size={20}
                    color={theme.textSecondary}
                    strokeWidth={1.9}
                  />
                )}
                <Text style={[styles.quickActionLabel, { color: theme.text }]}>
                  {conversation.isPinned ? 'Unpin' : 'Pin'}
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          ABOUT
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={[styles.aboutText, { color: theme.text }]}>
            {contact.about || 'No status set.'}
          </Text>
          {contact.email ? (
            <Text style={[styles.metaDetail, { color: theme.textSecondary }]}>
              Email: {contact.email}
            </Text>
          ) : null}
          {contact.city ? (
            <Text style={[styles.metaDetail, { color: theme.textSecondary }]}>
              Location: {contact.city}
            </Text>
          ) : null}
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            SHARED MEDIA ({sharedMedia.length})
          </Text>
          <Pressable
            onPress={() => router.push(`/shared-media/${contact.id}`)}
            hitSlop={8}
            style={styles.viewAllBtn}
          >
            <Text style={[styles.viewAllText, { color: theme.accent }]}>
              View All
            </Text>
            <ChevronRight size={14} color={theme.accent} strokeWidth={2.2} />
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          {sharedMedia.length === 0 ? (
            <Text style={[styles.emptyMediaText, { color: theme.textTertiary }]}>
              No shared media in this conversation yet.
            </Text>
          ) : (
            <View style={styles.mediaGrid}>
              {sharedMedia.slice(0, 6).map((msg) => (
                <Pressable
                  key={msg.id}
                  onPress={() => setViewerUri(msg.imageUri!)}
                  accessibilityRole="button"
                  accessibilityLabel="Preview shared image"
                  style={styles.mediaThumbWrap}
                >
                  <MediaImage
                    uri={msg.imageUri!}
                    style={styles.mediaThumb}
                    compactFallback
                  />
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {conversation ? (
          <>
            <Text
              style={[styles.sectionLabel, { color: theme.textSecondary }]}
            >
              CONVERSATION
            </Text>
            <View
              style={[
                styles.actionCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  void toggleArchive(conversation.id);
                }}
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceSecondary
                      : 'transparent',
                  },
                ]}
              >
                {conversation.isArchived ? (
                  <ArchiveRestore
                    size={19}
                    color={theme.textSecondary}
                    strokeWidth={1.9}
                  />
                ) : (
                  <Archive
                    size={19}
                    color={theme.textSecondary}
                    strokeWidth={1.9}
                  />
                )}
                <Text style={[styles.actionLabel, { color: theme.text }]}>
                  {conversation.isArchived
                    ? 'Unarchive Conversation'
                    : 'Archive Conversation'}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleDeleteConversation}
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceSecondary
                      : 'transparent',
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: theme.border,
                  },
                ]}
              >
                <Trash2 size={19} color={theme.danger} strokeWidth={1.9} />
                <Text style={[styles.actionLabel, { color: theme.danger }]}>
                  Delete Conversation
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>

      <ImageViewerModal uri={viewerUri} onClose={() => setViewerUri(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  name: {
    ...Typography.headerTitle,
    fontSize: 22,
    marginTop: Spacing.md,
  },
  username: {
    ...Typography.subtitle,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 6,
  },
  statusText: {
    ...Typography.meta,
    fontWeight: '500',
  },
  sourcePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sourcePillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  quickActionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  quickActionLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  sectionLabel: {
    ...Typography.sectionLabel,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: Spacing.sm,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.xl,
    gap: 6,
  },
  aboutText: {
    ...Typography.body,
  },
  metaDetail: {
    ...Typography.meta,
    fontSize: 13,
  },
  emptyMediaText: {
    ...Typography.subtitle,
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  mediaThumbWrap: {
    width: '31.8%',
    aspectRatio: 1,
    borderRadius: Radii.sm,
    overflow: 'hidden',
  },
  mediaThumb: {
    width: '100%',
    height: '100%',
  },
  actionCard: {
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
});
