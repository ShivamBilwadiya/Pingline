import { AvatarTones } from '@/constants/theme';
import { Contact } from '@/types/messaging';

const USERS_ENDPOINT = 'https://jsonplaceholder.typicode.com/users';

interface JsonPlaceholderUser {
  id: number;
  name: string;
  username: string;
  email?: string;
  address?: {
    city?: string;
  };
  company?: {
    name?: string;
    catchPhrase?: string;
  };
}

export interface RemoteContactsFetchResult {
  ok: boolean;
  contacts: Contact[];
  isEmpty: boolean;
  aborted?: boolean;
  error?: string;
}

const TONE_VALUES = Object.values(AvatarTones);

function isValidRemoteUser(item: unknown): item is JsonPlaceholderUser {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.username === 'string' &&
    candidate.username.trim().length > 0
  );
}

function mapRemoteUserToContact(user: JsonPlaceholderUser, now: number): Contact {
  const cleanUsername = user.username
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  const companyName = user.company?.name?.trim();
  const catchPhrase = user.company?.catchPhrase?.trim();
  const city = user.address?.city?.trim();

  const aboutParts = [
    companyName ? `Team: ${companyName}` : null,
    catchPhrase ?? null,
    city ? `Based in ${city}` : null,
  ].filter(Boolean);

  return {
    id: `remote-user-${user.id}`,
    name: user.name.trim(),
    username: cleanUsername || `user_${user.id}`,
    avatarUri: null,
    avatarTone: TONE_VALUES[user.id % TONE_VALUES.length],
    about:
      aboutParts.join(' · ') || 'Remote directory contact from JSONPlaceholder.',
    isOnline: user.id % 3 !== 0,
    lastSeenAt:
      user.id % 3 !== 0 ? now : now - ((user.id * 23) % 180) * 60 * 1000,
    source: 'remote',
    email: typeof user.email === 'string' ? user.email.trim() : undefined,
    company: companyName,
    city,
  };
}

export async function fetchRemoteContacts(
  signal?: AbortSignal,
  options?: { simulateOffline?: boolean }
): Promise<RemoteContactsFetchResult> {
  if (options?.simulateOffline) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (signal?.aborted) {
      return { ok: false, contacts: [], isEmpty: false, aborted: true };
    }
    return {
      ok: false,
      contacts: [],
      isEmpty: false,
      error: 'Simulated offline network failure (Developer Demo Mode).',
    };
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 10000);

  const onExternalAbort = () => timeoutController.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const response = await fetch(USERS_ENDPOINT, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: timeoutController.signal,
    });

    if (!response.ok) {
      return {
        ok: false,
        contacts: [],
        isEmpty: false,
        error: `Remote server returned HTTP ${response.status}.`,
      };
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      return {
        ok: false,
        contacts: [],
        isEmpty: false,
        error: 'Unexpected response format from remote contacts API.',
      };
    }

    if (payload.length === 0) {
      return {
        ok: true,
        contacts: [],
        isEmpty: true,
      };
    }

    const now = Date.now();
    const seenIds = new Set<string>();
    const seenUsernames = new Set<string>();
    const contacts: Contact[] = [];

    for (const rawItem of payload) {
      if (!isValidRemoteUser(rawItem)) continue;
      const mapped = mapRemoteUserToContact(rawItem, now);
      if (seenIds.has(mapped.id) || seenUsernames.has(mapped.username)) {
        continue;
      }
      seenIds.add(mapped.id);
      seenUsernames.add(mapped.username);
      contacts.push(mapped);
    }

    if (contacts.length === 0) {
      return {
        ok: false,
        contacts: [],
        isEmpty: false,
        error: 'Remote API returned no valid contact records.',
      };
    }

    return {
      ok: true,
      contacts,
      isEmpty: false,
    };
  } catch (err) {
    if (signal?.aborted) {
      return {
        ok: false,
        contacts: [],
        isEmpty: false,
        aborted: true,
      };
    }
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        contacts: [],
        isEmpty: false,
        error: 'Request timed out while contacting the remote directory.',
      };
    }
    return {
      ok: false,
      contacts: [],
      isEmpty: false,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to reach the remote contacts API.',
    };
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
