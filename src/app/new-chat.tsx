import { useRouter } from 'expo-router';
import { Users, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { SearchBar } from '@/components/SearchBar';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { triggerLightHaptic } from '@/services/haptics';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { Contact } from '@/types/messaging';
import { formatLastSeen } from '@/utils/formatTime';

export default function NewChatScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [query, setQuery] = useState('');

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);
  const getOrCreateConversation = useMessagingStore(
    (s) => s.getOrCreateConversation
  );

  const filteredContacts = useMemo(() => {
    const seen = new Set<string>();
    const all: Contact[] = [];
    for (const c of [...localContacts, ...remoteContacts]) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        all.push(c);
      }
    }

    const normalized = query.trim().toLowerCase();
    const sorted = all.sort((a, b) => a.name.localeCompare(b.name));
    if (!normalized) return sorted;

    return sorted.filter(
      (c) =>
        c.name.toLowerCase().includes(normalized) ||
        c.username.toLowerCase().includes(normalized)
    );
  }, [localContacts, remoteContacts, query]);

  const handleSelectContact = async (contact: Contact) => {
    triggerLightHaptic();
    const convId = await getOrCreateConversation(contact.id);
    router.replace(`/chat/${convId}`);
  };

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
        <View style={styles.titleBar}>
          <Text style={[styles.title, { color: theme.text }]}>
            New Conversation
          </Text>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            accessibilityLabel="Close"
            style={({ pressed }) => [
              styles.closeBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <X size={21} color={theme.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>

        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search contacts"
        />
      </View>

      <FlatList
        data={filteredContacts}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          filteredContacts.length === 0 ? styles.emptyContent : undefined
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
          <Pressable
            onPress={() => void handleSelectContact(item)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : theme.background,
              },
            ]}
          >
            <Avatar
              name={item.name}
              uri={item.avatarUri}
              tone={item.avatarTone}
              size={44}
              isOnline={item.isOnline}
              ringColor={theme.background}
            />
            <View style={styles.info}>
              <View style={styles.nameLine}>
                <Text
                  style={[styles.name, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <View
                  style={[
                    styles.sourceBadge,
                    {
                      backgroundColor:
                        item.source === 'remote'
                          ? theme.accentMuted
                          : theme.surfaceSecondary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.sourceBadgeText,
                      {
                        color:
                          item.source === 'remote'
                            ? theme.accent
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    {item.source === 'remote' ? 'Remote' : 'Local'}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.subtitle,
                  {
                    color: item.isOnline ? theme.online : theme.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                @{item.username} ·{' '}
                {formatLastSeen(item.lastSeenAt, item.isOnline)}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={Users}
            title="No matching contacts"
            description={`No contacts matched "${query.trim()}".`}
            actionLabel="Clear search"
            onAction={() => setQuery('')}
          />
        }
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
  titleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.headerTitle,
    fontSize: 19,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -Spacing.xs,
  },
  emptyContent: {
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    gap: Spacing.md,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  name: {
    ...Typography.rowTitle,
    flexShrink: 1,
  },
  sourceBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.sm,
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  subtitle: {
    ...Typography.meta,
    fontSize: 13,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 72,
  },
});
