import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  Bell,
  Check,
  ChevronRight,
  Database,
  Eye,
  Info,
  Moon,
  RotateCcw,
  Shield,
  Sliders,
  Smartphone,
  Sun,
  Trash2,
  Vibrate,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { InfoModal, type InfoRow } from '@/components/InfoModal';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/services/haptics';
import { requestNotificationPermission } from '@/services/notificationService';
import { useMessagingStore } from '@/store/useMessagingStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { ThemeMode } from '@/types/messaging';
import { formatBytes } from '@/utils/formatTime';

type ActiveModal = 'privacy' | 'storage' | 'about' | null;

const THEME_OPTIONS: {
  mode: ThemeMode;
  label: string;
  icon: typeof Sun;
}[] = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'System', icon: Smartphone },
];

export default function SettingsScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [storageRows, setStorageRows] = useState<InfoRow[]>([]);

  const profile = useProfileStore((s) => s.profile);
  const settings = useSettingsStore((s) => s.settings);
  const setThemeMode = useSettingsStore((s) => s.setThemeMode);
  const setMessageAlerts = useSettingsStore((s) => s.setMessageAlerts);
  const setShowPreviews = useSettingsStore((s) => s.setShowPreviews);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);

  const clearChatHistory = useMessagingStore((s) => s.clearChatHistory);
  const restoreSampleChats = useMessagingStore((s) => s.restoreSampleChats);
  const getStorageStats = useMessagingStore((s) => s.getStorageStats);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const openStorageModal = async () => {
    triggerLightHaptic();
    const stats = await getStorageStats();
    setStorageRows([
      {
        label: 'Active Conversations',
        value: String(stats.conversationCount - stats.archivedCount),
      },
      { label: 'Archived Conversations', value: String(stats.archivedCount) },
      { label: 'Stored Messages', value: String(stats.messageCount) },
      { label: 'Media Attachments', value: String(stats.mediaCount) },
      { label: 'Saved Drafts', value: String(stats.draftCount) },
      { label: 'Local Demo Contacts', value: String(stats.localContactCount) },
      {
        label: 'Cached Remote Contacts',
        value: String(stats.remoteContactCount),
      },
      { label: 'AsyncStorage Used', value: formatBytes(stats.totalBytes) },
    ]);
    setActiveModal('storage');
  };

  const handleToggleMessageAlerts = async (enabled: boolean) => {
    triggerSelectionHaptic();
    if (enabled) {
      await requestNotificationPermission();
    }
    await setMessageAlerts(enabled);
  };

  const handleClearChatHistory = () => {
    triggerLightHaptic();
    Alert.alert(
      'Clear Chat History',
      'Remove all conversations, messages, drafts, and saved media attachments stored on this device? Your profile, contacts, and settings will remain intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear History',
          style: 'destructive',
          onPress: () => {
            void clearChatHistory().then(() => {
              triggerSuccessHaptic();
            });
          },
        },
      ]
    );
  };

  const handleRestoreDemoChats = () => {
    triggerLightHaptic();
    Alert.alert(
      'Restore Sample Conversations',
      'Replace current conversations with the initial local sample conversations?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            void restoreSampleChats().then(() => {
              triggerSuccessHaptic();
            });
          },
        },
      ]
    );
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
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            router.push('/profile');
          }}
          accessibilityRole="button"
          accessibilityLabel="Edit your profile"
          style={({ pressed }) => [
            styles.profileCard,
            {
              backgroundColor: pressed ? theme.surfaceSecondary : theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Avatar
            name={profile.displayName}
            uri={profile.avatarUri}
            size={56}
          />
          <View style={styles.profileInfo}>
            <Text
              style={[styles.profileName, { color: theme.text }]}
              numberOfLines={1}
            >
              {profile.displayName}
            </Text>
            <Text
              style={[styles.profileUsername, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              @{profile.username}
            </Text>
            {profile.about ? (
              <Text
                style={[styles.profileAbout, { color: theme.textTertiary }]}
                numberOfLines={1}
              >
                {profile.about}
              </Text>
            ) : null}
          </View>
          <ChevronRight size={18} color={theme.textTertiary} strokeWidth={2} />
        </Pressable>

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          APPEARANCE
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
          {THEME_OPTIONS.map((opt, idx) => {
            const Icon = opt.icon;
            const selected = settings.themeMode === opt.mode;
            return (
              <Pressable
                key={opt.mode}
                onPress={() => {
                  triggerSelectionHaptic();
                  void setThemeMode(opt.mode);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Use ${opt.label} theme`}
                style={({ pressed }) => [
                  styles.row,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceSecondary
                      : 'transparent',
                    borderTopWidth: idx === 0 ? 0 : StyleSheet.hairlineWidth,
                    borderTopColor: theme.border,
                  },
                ]}
              >
                <View style={styles.rowLeft}>
                  <Icon
                    size={19}
                    color={selected ? theme.accent : theme.textSecondary}
                    strokeWidth={1.9}
                  />
                  <Text style={[styles.rowLabel, { color: theme.text }]}>
                    {opt.label}
                  </Text>
                </View>
                {selected ? (
                  <Check size={18} color={theme.accent} strokeWidth={2.3} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          NOTIFICATIONS & INTERACTION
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
          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <Bell size={19} color={theme.textSecondary} strokeWidth={1.9} />
              <View style={styles.switchTextBlock}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>
                  Message Alerts
                </Text>
                <Text
                  style={[styles.rowSublabel, { color: theme.textSecondary }]}
                >
                  Allow local incoming-message notifications
                </Text>
              </View>
            </View>
            <Switch
              value={settings.notifications.messageAlerts}
              onValueChange={(val) => void handleToggleMessageAlerts(val)}
              trackColor={{ false: theme.border, true: theme.accent }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle message alerts"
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
            <View style={styles.switchLeft}>
              <Eye size={19} color={theme.textSecondary} strokeWidth={1.9} />
              <View style={styles.switchTextBlock}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>
                  Message Previews
                </Text>
                <Text
                  style={[styles.rowSublabel, { color: theme.textSecondary }]}
                >
                  Show message text in Chats and notifications
                </Text>
              </View>
            </View>
            <Switch
              value={settings.notifications.showPreviews}
              onValueChange={(val) => {
                triggerSelectionHaptic();
                void setShowPreviews(val);
              }}
              trackColor={{ false: theme.border, true: theme.accent }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle message previews"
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
            <View style={styles.switchLeft}>
              <Vibrate
                size={19}
                color={theme.textSecondary}
                strokeWidth={1.9}
              />
              <View style={styles.switchTextBlock}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>
                  Haptic Feedback
                </Text>
                <Text
                  style={[styles.rowSublabel, { color: theme.textSecondary }]}
                >
                  Tactile response on swipes and long presses
                </Text>
              </View>
            </View>
            <Switch
              value={settings.hapticsEnabled}
              onValueChange={(val) => void setHapticsEnabled(val)}
              trackColor={{ false: theme.border, true: theme.accent }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle haptic feedback"
            />
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          PRIVACY & STORAGE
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
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setActiveModal('privacy');
            }}
            accessibilityRole="button"
            accessibilityLabel="View privacy information"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
              },
            ]}
          >
            <View style={styles.rowLeft}>
              <Shield
                size={19}
                color={theme.textSecondary}
                strokeWidth={1.9}
              />
              <Text style={[styles.rowLabel, { color: theme.text }]}>
                Privacy Information
              </Text>
            </View>
            <ChevronRight
              size={18}
              color={theme.textTertiary}
              strokeWidth={2}
            />
          </Pressable>

          <Pressable
            onPress={() => void openStorageModal()}
            accessibilityRole="button"
            accessibilityLabel="View storage information"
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
            <View style={styles.rowLeft}>
              <Database
                size={19}
                color={theme.textSecondary}
                strokeWidth={1.9}
              />
              <Text style={[styles.rowLabel, { color: theme.text }]}>
                Storage Information
              </Text>
            </View>
            <ChevronRight
              size={18}
              color={theme.textTertiary}
              strokeWidth={2}
            />
          </Pressable>

          <Pressable
            onPress={handleRestoreDemoChats}
            accessibilityRole="button"
            accessibilityLabel="Restore sample conversations"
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
            <View style={styles.rowLeft}>
              <RotateCcw
                size={19}
                color={theme.textSecondary}
                strokeWidth={1.9}
              />
              <Text style={[styles.rowLabel, { color: theme.text }]}>
                Restore Sample Conversations
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleClearChatHistory}
            accessibilityRole="button"
            accessibilityLabel="Clear chat history"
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
            <View style={styles.rowLeft}>
              <Trash2 size={19} color={theme.danger} strokeWidth={1.9} />
              <Text style={[styles.rowLabel, { color: theme.danger }]}>
                Clear Chat History
              </Text>
            </View>
          </Pressable>
        </View>

        <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
          DEVELOPER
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
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              router.push('/demo');
            }}
            accessibilityRole="button"
            accessibilityLabel="Open developer and demo mode"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
              },
            ]}
          >
            <View style={styles.rowLeft}>
              <Sliders
                size={19}
                color={theme.textSecondary}
                strokeWidth={1.9}
              />
              <View style={styles.switchTextBlock}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>
                  Developer & Demo Mode
                </Text>
                <Text
                  style={[styles.rowSublabel, { color: theme.textSecondary }]}
                >
                  Simulate failures, incoming messages, alerts, and offline API
                </Text>
              </View>
            </View>
            <ChevronRight
              size={18}
              color={theme.textTertiary}
              strokeWidth={2}
            />
          </Pressable>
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
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setActiveModal('about');
            }}
            accessibilityRole="button"
            accessibilityLabel="About Pingline"
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed
                  ? theme.surfaceSecondary
                  : 'transparent',
              },
            ]}
          >
            <View style={styles.rowLeft}>
              <Info size={19} color={theme.textSecondary} strokeWidth={1.9} />
              <Text style={[styles.rowLabel, { color: theme.text }]}>
                About Pingline
              </Text>
            </View>
            <ChevronRight
              size={18}
              color={theme.textTertiary}
              strokeWidth={2}
            />
          </Pressable>

          <View
            style={[
              styles.row,
              {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.rowLabel, { color: theme.text }]}>
              App Version
            </Text>
            <Text style={[styles.versionValue, { color: theme.textSecondary }]}>
              {appVersion}
            </Text>
          </View>
        </View>
      </ScrollView>

      <InfoModal
        visible={activeModal === 'privacy'}
        title="Privacy Information"
        description="Pingline stores all conversations, messages, drafts, media files, and profile settings locally on your device. Only sample directory contacts are fetched read-only from the JSONPlaceholder public REST API."
        rows={[
          { label: 'Conversations & Messages', value: 'On-Device AsyncStorage' },
          { label: 'Attached Photos', value: 'App Document Directory' },
          { label: 'Remote Sample Directory', value: 'JSONPlaceholder (Read-Only)' },
          { label: 'Message Delivery', value: 'Locally Simulated' },
        ]}
        footerNote="No messages or personal profile fields are sent to any external server."
        onClose={() => setActiveModal(null)}
      />

      <InfoModal
        visible={activeModal === 'storage'}
        title="Storage Information"
        description="Live summary of Pingline data persisted locally on this device."
        rows={storageRows}
        footerNote="Attached images are copied from temporary picker caches into Pingline's document directory so they persist across app restarts."
        onClose={() => setActiveModal(null)}
      />

      <InfoModal
        visible={activeModal === 'about'}
        title="About Pingline"
        description="Pingline is a local-first mobile messaging application built with Expo, React Native, TypeScript, Expo Router, Zustand, and AsyncStorage."
        rows={[
          { label: 'Application', value: 'Pingline' },
          { label: 'Version', value: appVersion },
          { label: 'Remote Contacts API', value: 'jsonplaceholder.typicode.com' },
          { label: 'Messaging Engine', value: 'Local Simulation' },
        ]}
        footerNote="Message sending (Sending -> Sent -> Failed -> Retry) and demo notifications are simulated locally on-device without remote delivery infrastructure."
        onClose={() => setActiveModal(null)}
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
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    ...Typography.headerTitle,
    fontSize: 23,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    ...Typography.rowTitle,
    fontSize: 17,
  },
  profileUsername: {
    ...Typography.subtitle,
    fontSize: 13,
  },
  profileAbout: {
    ...Typography.meta,
    marginTop: 2,
  },
  sectionLabel: {
    ...Typography.sectionLabel,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  card: {
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: Spacing.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    minHeight: 48,
    paddingVertical: Spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowSublabel: {
    fontSize: 12,
    marginTop: 2,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    gap: Spacing.md,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  switchTextBlock: {
    flex: 1,
  },
  versionValue: {
    fontSize: 14,
    fontWeight: '500',
  },
});
