import { create } from 'zustand';

import { DEFAULT_SETTINGS } from '@/data/seed';
import { readStorageJson, STORAGE_KEYS, writeStorageJson } from '@/services/storage';
import { AppSettings, ThemeMode } from '@/types/messaging';

interface SettingsState {
  settings: AppSettings;
  hydrated: boolean;
  storageError: string | null;
  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setMessageAlerts: (enabled: boolean) => Promise<void>;
  setShowPreviews: (enabled: boolean) => Promise<void>;
  setHapticsEnabled: (enabled: boolean) => Promise<void>;
  setDemoAutoReply: (enabled: boolean) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  hydrated: false,
  storageError: null,

  hydrate: async () => {
    const res = await readStorageJson<AppSettings>(STORAGE_KEYS.SETTINGS);
    if (!res.ok) {
      set({ hydrated: true, storageError: res.error ?? 'Could not load settings' });
      return;
    }
    if (res.data) {
      set({
        settings: {
          ...DEFAULT_SETTINGS,
          ...res.data,
          notifications: {
            ...DEFAULT_SETTINGS.notifications,
            ...(res.data.notifications ?? {}),
          },
        },
        hydrated: true,
        storageError: null,
      });
    } else {
      await writeStorageJson(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
      set({ settings: DEFAULT_SETTINGS, hydrated: true, storageError: null });
    }
  },

  setThemeMode: async (themeMode) => {
    const next = { ...get().settings, themeMode };
    set({ settings: next });
    const res = await writeStorageJson(STORAGE_KEYS.SETTINGS, next);
    if (!res.ok) set({ storageError: res.error ?? null });
  },

  setMessageAlerts: async (messageAlerts) => {
    const prev = get().settings;
    const next: AppSettings = {
      ...prev,
      notifications: { ...prev.notifications, messageAlerts },
    };
    set({ settings: next });
    const res = await writeStorageJson(STORAGE_KEYS.SETTINGS, next);
    if (!res.ok) set({ storageError: res.error ?? null });
  },

  setShowPreviews: async (showPreviews) => {
    const prev = get().settings;
    const next: AppSettings = {
      ...prev,
      notifications: { ...prev.notifications, showPreviews },
    };
    set({ settings: next });
    const res = await writeStorageJson(STORAGE_KEYS.SETTINGS, next);
    if (!res.ok) set({ storageError: res.error ?? null });
  },

  setHapticsEnabled: async (hapticsEnabled) => {
    const next = { ...get().settings, hapticsEnabled };
    set({ settings: next });
    const res = await writeStorageJson(STORAGE_KEYS.SETTINGS, next);
    if (!res.ok) set({ storageError: res.error ?? null });
  },

  setDemoAutoReply: async (demoAutoReply) => {
    const next = { ...get().settings, demoAutoReply };
    set({ settings: next });
    const res = await writeStorageJson(STORAGE_KEYS.SETTINGS, next);
    if (!res.ok) set({ storageError: res.error ?? null });
  },
}));
