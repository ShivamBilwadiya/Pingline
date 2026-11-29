import { useRouter } from 'expo-router';
import { Cloud, Info, RefreshCw, Users } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { SearchBar } from '@/components/SearchBar';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { triggerLightHaptic } from '@/services/haptics';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { Contact } from '@/types/messaging';
import { formatLastSeen } from '@/utils/formatTime';

type SourceFilter = 'all' | 'remote' | 'local';

export default function ContactsScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<SourceFilter>('all');
  const activeControllerRef = useRef<AbortController | null>(null);

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);
  const remoteLoading = useContactStore((s) => s.remoteLoading);
  const remoteError = useContactStore((s) => s.remoteError);
  const remoteEmpty = useContactStore((s) => s.remoteEmpty);
  const usingCachedRemoteFallback = useContactStore(
    (s) => s.usingCachedRemoteFallback
  );
  const loadRemoteContacts = useContactStore((s) => s.loadRemoteContacts);

  const getOrCreateConversation = useMessagingStore(
    (s) => s.getOrCreateConversation
  );

  const triggerRemoteFetch = () => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    void loadRemoteContacts(controller.signal);
  };

  useEffect(() => {
    const controller = new AbortController();
    activeControllerRef.current = controller;
    void loadRemoteContacts(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadRemoteContacts]);

  const combinedContacts = useMemo(() => {
    if (filter === 'local') return localContacts;
    if (filter === 'remote') return remoteContacts;

    const seen = new Set<string>();
    const merged: Contact[] = [];
    for (const c of localContacts) {
      seen.add(c.id);
      merged.push(c);
    }
    for (const c of remoteContacts) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        merged.push(c);
      }
    }
    return merged;
  }, [filter, localContacts, remoteContacts]);

  const filteredContacts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const sorted = [...combinedContacts].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    if (!query) return sorted;

    return sorted.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.username.toLowerCase().includes(query) ||
        c.about.toLowerCase().includes(query) ||
        (c.company?.toLowerCase().includes(query) ?? false)
    );
  }, [combinedContacts, searchQuery]);

  const handleOpenChat = async (contact: Contact) => {
    triggerLightHaptic();
    const conversationId = await getOrCreateConversation(contact.id);
    router.push(`/chat/${conversationId}`);
  };

  const handleOpenProfile = (contactId: string) => {
    triggerLightHaptic();
    router.push(`/contact/${contactId}`);
  };

  const showFullScreenLoading =
    filter === 'remote' && remoteLoading && remoteContacts.length === 0;

  const showFullScreenError =
    filter === 'remote' &&
    Boolean(remoteError) &&
    remoteContacts.length === 0 &&
    !remoteLoading;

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
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Contacts</Text>
            <Text style={[styles.countLabel, { color: theme.textSecondary }]}>
              {remoteContacts.length} remote · {localContacts.length} local demo
            </Text>
          </View>

          <Pressable
            onPress={() => {
              triggerLightHaptic();
              triggerRemoteFetch();
            }}
            disabled={remoteLoading}
            hitSlop={8}
            accessibilityLabel="Refresh remote contacts"
            style={({ pressed }) => [
              styles.refreshBtn,
              {
                backgroundColor: theme.surfaceSecondary,
                borderColor: theme.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            {remoteLoading ? (
              <ActivityIndicator size="small" color={theme.accent} />
            ) : (
              <RefreshCw size={16} color={theme.text} strokeWidth={2} />
            )}
          </Pressable>
        </View>

        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search remote or local contacts"
        />

        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'remote', label: 'Remote API' },
              { key: 'local', label: 'Local Demo' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  triggerLightHaptic();
                  setFilter(tab.key);
                }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? theme.accentMuted
                      : theme.surfaceSecondary,
                    borderColor: active ? theme.accent : theme.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color: active ? theme.accent : theme.textSecondary,
                      fontWeight: active ? '600' : '500',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {remoteError && !showFullScreenError ? (
        <ErrorState
          compact
          message={
            usingCachedRemoteFallback
              ? `Remote API unavailable (${remoteError}) Showing cached directory and local contacts.`
              : `Remote API unavailable (${remoteError}) Showing local demo contacts.`
          }
          onRetry={triggerRemoteFetch}
        />
      ) : null}

      {!remoteError && usingCachedRemoteFallback && !remoteLoading ? (
        <View
          style={[
            styles.noticeBanner,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Cloud size={15} color={theme.textSecondary} strokeWidth={2} />
          <Text style={[styles.noticeText, { color: theme.textSecondary }]}>
            Showing cached remote contacts. Tap refresh to sync.
          </Text>
        </View>
      ) : null}

      {showFullScreenLoading ? (
        <LoadingState message="Fetching remote sample contacts..." />
      ) : showFullScreenError ? (
        <ErrorState
          title="Could not fetch remote contacts"
          message={remoteError ?? 'Unable to connect to JSONPlaceholder.'}
          onRetry={triggerRemoteFetch}
        />
      ) : (
        <FlatList
          data={filteredContacts}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={
            filteredContacts.length === 0 ? styles.emptyContent : styles.listPad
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
              onPress={() => void handleOpenChat(item)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: pressed
                    ? theme.surfaceSecondary
                    : theme.background,
                },
              ]}
            >
              <Pressable
                onPress={() => handleOpenProfile(item.id)}
                hitSlop={4}
                accessibilityLabel={`View ${item.name} profile`}
              >
                <Avatar
                  name={item.name}
                  uri={item.avatarUri}
                  tone={item.avatarTone}
                  size={46}
                  isOnline={item.isOnline}
                  ringColor={theme.background}
                />
              </Pressable>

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
                        borderColor: theme.borderSubtle,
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
                    styles.status,
                    {
                      color: item.isOnline ? theme.online : theme.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {formatLastSeen(item.lastSeenAt, item.isOnline)}
                  {item.company ? ` · ${item.company}` : ''}
                </Text>
              </View>

              <Pressable
                onPress={() => handleOpenProfile(item.id)}
                hitSlop={10}
                accessibilityLabel={`${item.name} details`}
                style={({ pressed }) => [
                  styles.infoButton,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceSecondary
                      : 'transparent',
                  },
                ]}
              >
                <Info size={19} color={theme.textSecondary} strokeWidth={1.8} />
              </Pressable>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              icon={Users}
              title={
                remoteEmpty && filter === 'remote'
                  ? 'No remote contacts returned'
                  : 'No contacts found'
              }
              description={
                searchQuery.trim()
                  ? `No contacts matched "${searchQuery.trim()}".`
                  : remoteEmpty && filter === 'remote'
                    ? 'The remote API returned an empty directory.'
                    : 'No contacts available in this view.'
              }
              actionLabel={
                searchQuery.trim()
                  ? 'Clear search'
                  : filter === 'remote'
                    ? 'Retry Fetch'
                    : undefined
              }
              onAction={
                searchQuery.trim()
                  ? () => setSearchQuery('')
                  : filter === 'remote'
                    ? triggerRemoteFetch
                    : undefined
              }
            />
          }
        />
      )}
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
    gap: Spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.headerTitle,
    fontSize: 23,
  },
  countLabel: {
    ...Typography.meta,
    fontWeight: '500',
    marginTop: 2,
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  filterChipText: {
    fontSize: 13,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  noticeText: {
    fontSize: 12,
    flex: 1,
  },
  emptyContent: {
    flexGrow: 1,
  },
  listPad: {
    paddingBottom: Spacing.lg,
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
    gap: 3,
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
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sourceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  status: {
    ...Typography.subtitle,
    fontSize: 13,
  },
  infoButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 74,
  },
});
