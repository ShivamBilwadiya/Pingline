import { create } from 'zustand';

import { DEFAULT_PROFILE } from '@/data/seed';
import { readStorageJson, STORAGE_KEYS, writeStorageJson } from '@/services/storage';
import { UserProfile } from '@/types/messaging';

interface ProfileState {
  profile: UserProfile;
  hydrated: boolean;
  storageError: string | null;
  hydrate: () => Promise<void>;
  updateProfile: (updates: Partial<Omit<UserProfile, 'id'>>) => Promise<boolean>;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: DEFAULT_PROFILE,
  hydrated: false,
  storageError: null,

  hydrate: async () => {
    const res = await readStorageJson<UserProfile>(STORAGE_KEYS.PROFILE);
    if (!res.ok) {
      set({ hydrated: true, storageError: res.error ?? 'Could not load profile' });
      return;
    }
    if (res.data) {
      set({ profile: { ...DEFAULT_PROFILE, ...res.data }, hydrated: true, storageError: null });
    } else {
      await writeStorageJson(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);
      set({ profile: DEFAULT_PROFILE, hydrated: true, storageError: null });
    }
  },

  updateProfile: async (updates) => {
    const next: UserProfile = {
      ...get().profile,
      ...updates,
    };
    set({ profile: next });
    const res = await writeStorageJson(STORAGE_KEYS.PROFILE, next);
    if (!res.ok) {
      set({ storageError: res.error ?? 'Failed to save profile' });
      return false;
    }
    set({ storageError: null });
    return true;
  },
}));
