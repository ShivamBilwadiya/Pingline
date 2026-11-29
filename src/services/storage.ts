import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  INITIALIZED: '@pingline/initialized_v1',
  CONTACTS: '@pingline/contacts',
  REMOTE_CONTACTS_CACHE: '@pingline/remote_contacts_cache',
  CONVERSATIONS: '@pingline/conversations',
  MESSAGES: '@pingline/messages',
  DRAFTS: '@pingline/drafts',
  LAST_CONVERSATION: '@pingline/last_conversation',
  PROFILE: '@pingline/profile',
  SETTINGS: '@pingline/settings',
} as const;

export interface StorageResult<T> {
  ok: boolean;
  data: T | null;
  error?: string;
}

export async function readStorageJson<T>(
  key: string,
  validator?: (value: unknown) => value is T
): Promise<StorageResult<T>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      return { ok: true, data: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return {
        ok: false,
        data: null,
        error: `Stored data for ${key} failed validation`,
      };
    }
    return { ok: true, data: parsed as T };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to parse local storage';
    return { ok: false, data: null, error: message };
  }
}

export async function writeStorageJson<T>(
  key: string,
  value: T
): Promise<{ ok: boolean; error?: string }> {
  try {
    const serialized = JSON.stringify(value);
    await AsyncStorage.setItem(key, serialized);
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to write local storage';
    return { ok: false, error: message };
  }
}

export async function readStorageString(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function writeStorageString(
  key: string,
  value: string | null
): Promise<void> {
  try {
    if (value === null) {
      await AsyncStorage.removeItem(key);
    } else {
      await AsyncStorage.setItem(key, value);
    }
  } catch {
    // Handled gracefully
  }
}

export async function readStorageFlag(key: string): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(key);
    return value === 'true';
  } catch {
    return false;
  }
}

export async function writeStorageFlag(key: string, value: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value ? 'true' : 'false');
  } catch {
    // Handled gracefully
  }
}

export async function measureStoredBytes(): Promise<number> {
  try {
    const keys = Object.values(STORAGE_KEYS);
    const pairs = await AsyncStorage.multiGet(keys);
    return pairs.reduce((sum, [, val]) => sum + (val ? val.length * 2 : 0), 0);
  } catch {
    return 0;
  }
}
