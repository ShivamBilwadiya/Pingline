import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';

let hydrationPromise: Promise<void> | null = null;

export function hydrateAllStores(): Promise<void> {
  if (!hydrationPromise) {
    hydrationPromise = Promise.all([
      useSettingsStore.getState().hydrate(),
      useProfileStore.getState().hydrate(),
      useContactStore.getState().hydrate(),
      useMessagingStore.getState().hydrate(),
    ]).then(() => undefined);
  }
  return hydrationPromise;
}
