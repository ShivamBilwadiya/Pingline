import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettingsStore } from '@/store/useSettingsStore';

function isHapticsActive(): boolean {
  if (Platform.OS === 'web') return false;
  return useSettingsStore.getState().settings.hapticsEnabled;
}

export function triggerLightHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function triggerMediumHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function triggerSelectionHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.selectionAsync().catch(() => {});
}

export function triggerSuccessHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
