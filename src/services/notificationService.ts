import {
  AndroidImportance,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Alert, AppState, Linking, Platform } from 'react-native';

export type NotificationPermissionOutcome =
  | { granted: true; status: string }
  | {
      granted: false;
      status: string;
      canAskAgain: boolean;
      unavailable?: boolean;
      reason: string;
    };

export interface DemoNotificationResult {
  scheduled: boolean;
  notificationId?: string;
  reason?: string;
}

const CHANNEL_ID = 'pingline-messages';
const recentNotificationKeys = new Map<string, number>();
let handlerConfigured = false;
let activeConversationGetter: (() => string | null) | null = null;

export function configureNotificationHandler(
  getActiveConversationId: () => string | null
): void {
  activeConversationGetter = getActiveConversationId;
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;

  setNotificationHandler({
    handleNotification: async (notification) => {
      const targetConvId =
        typeof notification.request.content.data?.conversationId === 'string'
          ? notification.request.content.data.conversationId
          : null;

      const currentConvId = activeConversationGetter?.() ?? null;
      const isViewingTargetInForeground =
        AppState.currentState === 'active' &&
        targetConvId !== null &&
        currentConvId === targetConvId;

      if (isViewingTargetInForeground) {
        return {
          shouldShowBanner: false,
          shouldShowList: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
        };
      }

      return {
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      };
    },
  });

  if (Platform.OS === 'android') {
    void setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Messages',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 180, 120, 180],
    }).catch(() => {});
  }
}

export async function getNotificationPermissionState(): Promise<NotificationPermissionOutcome> {
  if (Platform.OS === 'web') {
    return {
      granted: false,
      status: 'unavailable',
      canAskAgain: false,
      unavailable: true,
      reason: 'Local notifications are not supported in the web browser.',
    };
  }

  try {
    const current = await getPermissionsAsync();
    if (
      current.granted ||
      current.ios?.status === IosAuthorizationStatus.PROVISIONAL
    ) {
      return { granted: true, status: 'granted' };
    }
    return {
      granted: false,
      status: current.status,
      canAskAgain: current.canAskAgain,
      reason: 'Notifications are not yet enabled for Pingline.',
    };
  } catch {
    return {
      granted: false,
      status: 'unavailable',
      canAskAgain: false,
      unavailable: true,
      reason: 'Notifications are unavailable in this runtime environment.',
    };
  }
}

function promptNotificationRationale(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      'Enable Local Notifications',
      'Pingline uses local notifications to alert you about simulated incoming messages and jump directly to the conversation when tapped.',
      [
        { text: 'Not Now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Allow', onPress: () => resolve(true) },
      ]
    );
  });
}

export async function requestNotificationPermission(): Promise<NotificationPermissionOutcome> {
  const existing = await getNotificationPermissionState();
  if (existing.granted || existing.unavailable) {
    return existing;
  }

  if (existing.status === 'undetermined') {
    const agreed = await promptNotificationRationale();
    if (!agreed) {
      return {
        granted: false,
        status: 'denied',
        canAskAgain: true,
        reason: 'Notification permission request was cancelled.',
      };
    }
  } else if (!existing.canAskAgain) {
    Alert.alert(
      'Notifications Disabled',
      'Notification access was previously denied. Enable notifications in device Settings to receive local alerts.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Settings',
          onPress: () => {
            void Linking.openSettings();
          },
        },
      ]
    );
    return existing;
  }

  try {
    const requested = await requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });

    if (
      requested.granted ||
      requested.ios?.status === IosAuthorizationStatus.PROVISIONAL
    ) {
      return { granted: true, status: 'granted' };
    }

    return {
      granted: false,
      status: requested.status,
      canAskAgain: requested.canAskAgain,
      reason: 'Notification permission was denied.',
    };
  } catch {
    return {
      granted: false,
      status: 'unavailable',
      canAskAgain: false,
      unavailable: true,
      reason: 'Unable to request notification permissions in this environment.',
    };
  }
}

export async function scheduleLocalMessageNotification(params: {
  conversationId: string;
  contactName: string;
  messageBody: string;
  activeConversationId: string | null;
  messageAlertsEnabled: boolean;
  showPreviews: boolean;
  delaySeconds?: number;
}): Promise<DemoNotificationResult> {
  if (!params.messageAlertsEnabled) {
    return {
      scheduled: false,
      reason: 'Message alerts are turned off in Settings.',
    };
  }

  if (Platform.OS === 'web') {
    return {
      scheduled: false,
      reason: 'Local notifications are unavailable on web.',
    };
  }

  const delay = params.delaySeconds ?? 2;

  if (
    delay <= 1 &&
    AppState.currentState === 'active' &&
    params.activeConversationId === params.conversationId
  ) {
    return {
      scheduled: false,
      reason: 'Skipped because you are already viewing this conversation.',
    };
  }

  const dedupeKey = `${params.conversationId}:${params.messageBody}`;
  const now = Date.now();
  const lastAt = recentNotificationKeys.get(dedupeKey);
  if (lastAt && now - lastAt < 3000) {
    return {
      scheduled: false,
      reason: 'Duplicate notification suppressed.',
    };
  }

  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    return {
      scheduled: false,
      reason: perm.reason,
    };
  }

  try {
    recentNotificationKeys.set(dedupeKey, now);

    const body = params.showPreviews
      ? params.messageBody
      : 'New local demo message';

    const notificationId = await scheduleNotificationAsync({
      content: {
        title: params.contactName,
        body,
        sound: true,
        data: {
          conversationId: params.conversationId,
        },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, delay),
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
    });

    return {
      scheduled: true,
      notificationId,
    };
  } catch (err) {
    return {
      scheduled: false,
      reason:
        err instanceof Error
          ? err.message
          : 'Failed to schedule local notification.',
    };
  }
}
