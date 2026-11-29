import { create } from 'zustand';

import { createSeedData } from '@/data/seed';
import { fetchRemoteContacts } from '@/services/contactApi';
import {
  readStorageFlag,
  readStorageJson,
  STORAGE_KEYS,
  writeStorageFlag,
  writeStorageJson,
} from '@/services/storage';
import { Contact } from '@/types/messaging';

interface ContactState {
  localContacts: Contact[];
  remoteContacts: Contact[];
  remoteLoading: boolean;
  remoteError: string | null;
  remoteEmpty: boolean;
  usingCachedRemoteFallback: boolean;
  simulateOfflineApi: boolean;
  lastFetchedAt: number | null;
  hydrated: boolean;
  storageError: string | null;

  hydrate: () => Promise<void>;
  setSimulateOfflineApi: (offline: boolean) => void;
  loadRemoteContacts: (signal?: AbortSignal) => Promise<void>;
  restoreSeedLocalContacts: () => Promise<void>;
}

function isContactArray(value: unknown): value is Contact[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as Contact).id === 'string' &&
        typeof (item as Contact).name === 'string'
    )
  );
}

export const useContactStore = create<ContactState>((set, get) => ({
  localContacts: [],
  remoteContacts: [],
  remoteLoading: false,
  remoteError: null,
  remoteEmpty: false,
  usingCachedRemoteFallback: false,
  simulateOfflineApi: false,
  lastFetchedAt: null,
  hydrated: false,
  storageError: null,

  setSimulateOfflineApi: (simulateOfflineApi) => set({ simulateOfflineApi }),

  hydrate: async () => {
    const initialized = await readStorageFlag(STORAGE_KEYS.INITIALIZED);

    if (!initialized) {
      const seed = createSeedData();
      const res = await writeStorageJson(STORAGE_KEYS.CONTACTS, seed.contacts);
      set({
        localContacts: seed.contacts,
        hydrated: true,
        storageError: res.error ?? null,
      });
      return;
    }

    const [localRes, cachedRemoteRes] = await Promise.all([
      readStorageJson<Contact[]>(STORAGE_KEYS.CONTACTS, isContactArray),
      readStorageJson<Contact[]>(
        STORAGE_KEYS.REMOTE_CONTACTS_CACHE,
        isContactArray
      ),
    ]);

    const seedFallback = createSeedData();
    const localContacts =
      localRes.ok && localRes.data ? localRes.data : seedFallback.contacts;

    const cachedRemote =
      cachedRemoteRes.ok && cachedRemoteRes.data ? cachedRemoteRes.data : [];

    set({
      localContacts,
      remoteContacts: cachedRemote,
      usingCachedRemoteFallback: cachedRemote.length > 0,
      hydrated: true,
      storageError: localRes.error ?? null,
    });
  },

  loadRemoteContacts: async (signal) => {
    if (get().remoteLoading) return;

    set({
      remoteLoading: true,
      remoteError: null,
      remoteEmpty: false,
    });

    const result = await fetchRemoteContacts(signal, {
      simulateOffline: get().simulateOfflineApi,
    });

    if (result.aborted) {
      set({ remoteLoading: false });
      return;
    }

    if (result.ok) {
      if (result.isEmpty) {
        set({
          remoteContacts: [],
          remoteLoading: false,
          remoteError: null,
          remoteEmpty: true,
          usingCachedRemoteFallback: false,
          lastFetchedAt: Date.now(),
        });
        return;
      }

      const localIds = new Set(get().localContacts.map((c) => c.id));
      const localUsernames = new Set(
        get().localContacts.map((c) => c.username.toLowerCase())
      );

      const dedupedRemote = result.contacts.filter(
        (c) =>
          !localIds.has(c.id) &&
          !localUsernames.has(c.username.toLowerCase())
      );

      await writeStorageJson(
        STORAGE_KEYS.REMOTE_CONTACTS_CACHE,
        dedupedRemote
      );

      set({
        remoteContacts: dedupedRemote,
        remoteLoading: false,
        remoteError: null,
        remoteEmpty: dedupedRemote.length === 0,
        usingCachedRemoteFallback: false,
        lastFetchedAt: Date.now(),
      });
      return;
    }

    const cached = await readStorageJson<Contact[]>(
      STORAGE_KEYS.REMOTE_CONTACTS_CACHE,
      isContactArray
    );
    const fallbackContacts =
      cached.ok && cached.data && cached.data.length > 0
        ? cached.data
        : get().remoteContacts;

    set({
      remoteContacts: fallbackContacts,
      remoteLoading: false,
      remoteError:
        result.error ?? 'Failed to fetch contacts from remote API.',
      remoteEmpty: false,
      usingCachedRemoteFallback: fallbackContacts.length > 0,
    });
  },

  restoreSeedLocalContacts: async () => {
    const seed = createSeedData();
    set({ localContacts: seed.contacts, simulateOfflineApi: false });
    await writeStorageJson(STORAGE_KEYS.CONTACTS, seed.contacts);
    await writeStorageFlag(STORAGE_KEYS.INITIALIZED, true);
  },
}));
