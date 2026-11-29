import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  BellRing,
  MessageSquarePlus,
  MessageSquareReply,
  RotateCcw,
  Trash2,
  WifiOff,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/services/haptics';
import { scheduleLocalMessageNotification } from '@/services/notificationService';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { Contact, Message } from '@/types/messaging';

export default function DeveloperDemoScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const localContacts = useContactStore((s) => s.localContacts);
  const remoteContacts = useContactStore((s) => s.remoteContacts);
  const simulateOfflineApi = useContactStore((s) => s.simulateOfflineApi);
  const setSimulateOfflineApi = useContactStore(
    (s) => s.setSimulateOfflineApi
  );

  const conversations = useMessagingStore((s) => s.conversations);
  const messagesByConversation = useMessagingStore(
    (s) => s.messagesByConversation
  );
  const simulateNextFailure = useMessagingStore((s) => s.simulateNextFailure);
  const setSimulateNextFailure = useMessagingStore(
    (s) => s.setSimulateNextFailure
  );
  const triggerDemoReply = useMessagingStore((s) => s.triggerDemoReply);
  const sendMessage = useMessagingStore((s) => s.sendMessage);
  const retryMessage = useMessagingStore((s) => s.retryMessage);
  const getOrCreateConversation = useMessagingStore(
    (s) => s.getOrCreateConversation
  );
  const clearChatHistory = useMessagingStore((s) => s.clearChatHistory);
  const restoreSampleChats = useMessagingStore((s) => s.restoreSampleChats);

  const settings = useSettingsStore((s) => s.settings);
  const setDemoAutoReply = useSettingsStore((s) => s.setDemoAutoReply);

  const contactMap = useMemo(() => {
    const map = new Map<string, Contact>();
    for (const c of [...remoteContacts, ...localContacts]) {
      map.set(c.id, c);
    }
    return map;
  }, [localContacts, remoteContacts]);

  const targetConversation = useMemo(() => {
    if (selectedConvId) {
      const found = conversations.find((c) => c.id === selectedConvId);
      if (found) return found;
    }
    return conversations.find((c) => !c.isArchived) ?? conversations[0] ?? null;
  }, [conversations, selectedConvId]);

  const targetContact = targetConversation
    ? contactMap.get(targetConversation.contactId)
    : undefined;

  const failedMessages = useMemo(() => {
    const list: { message: Message; contactName: string }[] = [];
    for (const [convId, msgs] of Object.entries(messagesByConversation)) {
      const conv = conversations.find((c) => c.id === convId);
      const name = conv
        ? contactMap.get(conv.contactId)?.name ?? 'Conversation'
        : 'Conversation';
      for (const m of msgs) {
        if (m.status === 'failed') {
          list.push({ message: m, contactName: name });
        }
      }
    }
    return list;
  }, [messagesByConversation, conversations, contactMap]);

  const handleSimulateIncoming = async () => {
    if (!targetConversation) {
      setStatusNotice('No conversation available. Create or restore chats first.');
      return;
    }
    triggerSuccessHaptic();
    await triggerDemoReply(
      targetConversation.id,
      `Local demo incoming message (${new Date().toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}).`
    );
    setStatusNotice(
      `Added local demo incoming message to ${targetContact?.name ?? 'conversation'}.`
    );
  };

  const handleCreateFailedMessage = async () => {
    if (!targetConversation) {
      setStatusNotice('No conversation available.');
      return;
    }
    triggerLightHaptic();
    setSimulateNextFailure(true);
    await sendMessage(targetConversation.id, {
      text: 'Simulated failed message for retry testing.',
    });
    setStatusNotice(
      `Created failed outgoing message in ${targetContact?.name ?? 'chat'}. Retry it below or inside the chat.`
    );
  };

  const handleScheduleNotification = async () => {
    if (!targetConversation) {
      setStatusNotice('No conversation available.');
      return;
    }
    triggerLightHaptic();
    const res = await scheduleLocalMessageNotification({
      conversationId: targetConversation.id,
      contactName: targetContact?.name ?? 'Pingline Contact',
      messageBody: 'Local demo notification — tap to navigate to this thread.',
      activeConversationId: useMessagingStore.getState().activeConversationId,
      messageAlertsEnabled: settings.notifications.messageAlerts,
      showPreviews: settings.notifications.showPreviews,
      delaySeconds: 3,
    });

    if (res.scheduled) {
      triggerSuccessHaptic();
      setStatusNotice(
        `Scheduled local notification for ${targetContact?.name ?? 'contact'} in 3 seconds. Tap it to test deep linking.`
      );
    } else {
      setStatusNotice(res.reason ?? 'Could not schedule notification.');
    }
  };

  const handleCreateEmptyChat = async () => {
    const contactsWithoutConv = [...localContacts, ...remoteContacts].filter(
      (c) => !conversations.some((conv) => conv.contactId === c.id)
    );
    const candidate = contactsWithoutConv[0] ?? localContacts[0];
    if (!candidate) {
      setStatusNotice('No contacts available.');
      return;
    }
    triggerLightHaptic();
    const convId = await getOrCreateConversation(candidate.id);
    router.push(`/chat/${convId}`);
  };

  const handleClearAll = () => {
    Alert.alert(
      'Test Empty Conversations',
      'Clear all conversations and messages to inspect empty states?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            void clearChatHistory().then(() => {
              triggerSuccessHaptic();
              setStatusNotice('Cleared all conversations and messages.');
            });
          },
        },
      ]
    );
  };

  const handleRestoreDemo = () => {
    Alert.alert(
      'Restore Initial Demo Data',
      'Restore sample local contacts, conversations, and messages?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            void restoreSampleChats().then(() => {
              triggerSuccessHaptic();
              setStatusNotice('Restored initial local demo conversations.');
            });
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Developer & Demo Mode"
        subtitle="Local device simulation tools"
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={[styles.infoBannerText, { color: theme.textSecondary }]}>
            All controls here run locally on-device for evaluation and testing.
            No remote messaging server is involved.
          </Text>
        </View>

        {statusNotice ? (
          <View
            style={[
              styles.noticeBox,
              {
                backgroundColor: theme.accentMuted,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.noticeText, { color: theme.accent }]}>
              {statusNotice}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          TARGET CONVERSATION
        </Text>
        {conversations.length === 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.emptyHint, { color: theme.textSecondary }]}>
              No conversations exist. Restore demo data or create an empty chat
              below.
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {conversations.map((conv) => {
              const contact = contactMap.get(conv.contactId);
              const selected = targetConversation?.id === conv.id;
              return (
                <Pressable
                  key={conv.id}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setSelectedConvId(conv.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${contact?.name ?? 'conversation'}`}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? theme.accentMuted
                        : theme.surface,
                      borderColor: selected ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? theme.accent : theme.text },
                    ]}
                  >
                    {contact?.name ?? 'Conversation'}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          MESSAGING & LIFECYCLE
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => void handleSimulateIncoming()}
            accessibilityRole="button"
            accessibilityLabel="Simulate local incoming message"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
              },
            ]}
          >
            <MessageSquareReply size={19} color={theme.accent} strokeWidth={1.9} />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Simulate Incoming Message
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Appends a local demo message to{' '}
                {targetContact?.name ?? 'selected chat'}
              </Text>
            </View>
          </Pressable>

          <View
            style={[
              styles.switchRow,
              {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <MessageSquareReply
              size={19}
              color={theme.textSecondary}
              strokeWidth={1.9}
            />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Auto-Reply on Send (Demo)
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Generates a local reply after sending any message
              </Text>
            </View>
            <Switch
              value={settings.demoAutoReply}
              onValueChange={(val) => {
                triggerSelectionHaptic();
                void setDemoAutoReply(val);
              }}
              trackColor={{ false: theme.border, true: theme.accent }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle local demo auto-reply"
            />
          </View>

          <View
            style={[
              styles.switchRow,
              {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <AlertTriangle
              size={19}
              color={simulateNextFailure ? theme.danger : theme.textSecondary}
              strokeWidth={1.9}
            />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Arm Next Send Failure
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Next outgoing message transitions Sending → Failed
              </Text>
            </View>
            <Switch
              value={simulateNextFailure}
              onValueChange={(val) => {
                triggerSelectionHaptic();
                setSimulateNextFailure(val);
              }}
              trackColor={{ false: theme.border, true: theme.danger }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle simulated send failure"
            />
          </View>

          <Pressable
            onPress={() => void handleCreateFailedMessage()}
            accessibilityRole="button"
            accessibilityLabel="Create failed message for retry test"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <AlertTriangle size={19} color={theme.danger} strokeWidth={1.9} />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Trigger Failed Outgoing Message
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Sends and fails a message in{' '}
                {targetContact?.name ?? 'selected chat'}
              </Text>
            </View>
          </Pressable>
        </View>

        {failedMessages.length > 0 ? (
          <>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              FAILED MESSAGES ({failedMessages.length})
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              {failedMessages.map(({ message, contactName }, idx) => (
                <View
                  key={message.id}
                  style={[
                    styles.row,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.border,
                    },
                  ]}
                >
                  <View style={styles.rowBody}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>
                      {contactName}
                    </Text>
                    <Text
                      style={[styles.rowSub, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {message.text || 'Photo attachment'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      void retryMessage(message.conversationId, message.id);
                      setStatusNotice(`Retried message in ${contactName}.`);
                    }}
                    style={[
                      styles.inlineBtn,
                      {
                        backgroundColor: theme.accentMuted,
                        borderColor: theme.accent,
                      },
                    ]}
                  >
                    <RotateCcw size={13} color={theme.accent} strokeWidth={2.2} />
                    <Text
                      style={[styles.inlineBtnText, { color: theme.accent }]}
                    >
                      Retry
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          NOTIFICATIONS & REMOTE API
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => void handleScheduleNotification()}
            accessibilityRole="button"
            accessibilityLabel="Schedule test local notification"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
              },
            ]}
          >
            <BellRing size={19} color={theme.accent} strokeWidth={1.9} />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Schedule Test Notification (3s)
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Tests permission, banner delivery, and tap navigation
              </Text>
            </View>
          </Pressable>

          <View
            style={[
              styles.switchRow,
              {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <WifiOff
              size={19}
              color={simulateOfflineApi ? theme.danger : theme.textSecondary}
              strokeWidth={1.9}
            />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Simulate Offline API Mode
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Forces Contacts API fetch to fail so retry & fallback can be
                tested
              </Text>
            </View>
            <Switch
              value={simulateOfflineApi}
              onValueChange={(val) => {
                triggerSelectionHaptic();
                setSimulateOfflineApi(val);
              }}
              trackColor={{ false: theme.border, true: theme.danger }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle simulated offline API mode"
            />
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          DATA & EMPTY STATES
        </Text>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={() => void handleCreateEmptyChat()}
            accessibilityRole="button"
            accessibilityLabel="Open empty conversation"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
              },
            ]}
          >
            <MessageSquarePlus
              size={19}
              color={theme.textSecondary}
              strokeWidth={1.9}
            />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Test Empty Conversation
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Opens a conversation with no messages yet
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleRestoreDemo}
            accessibilityRole="button"
            accessibilityLabel="Restore initial demo data"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <RotateCcw
              size={19}
              color={theme.textSecondary}
              strokeWidth={1.9}
            />
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Restore Initial Demo Data
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Resets sample local contacts and conversations
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleClearAll}
            accessibilityRole="button"
            accessibilityLabel="Clear all conversations"
            style={({ pressed }) => [
              styles.row,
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
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: theme.danger }]}>
                Clear Conversations (Empty State)
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                Removes all conversations to test empty Chats UI
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  infoBanner: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.lg,
  },
  infoBannerText: {
    fontSize: 13,
    lineHeight: 18,
  },
  noticeBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.lg,
  },
  noticeText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  sectionLabel: {
    ...Typography.sectionLabel,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  chipsScroll: {
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  card: {
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: Spacing.xl,
  },
  emptyHint: {
    fontSize: 13,
    padding: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  inlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inlineBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
