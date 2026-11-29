import { create } from 'zustand';

import { createSeedData, DEMO_LOCAL_REPLIES } from '@/data/seed';
import { deletePersistedMedia } from '@/services/mediaService';
import { scheduleLocalMessageNotification } from '@/services/notificationService';
import {
  measureStoredBytes,
  readStorageFlag,
  readStorageJson,
  readStorageString,
  STORAGE_KEYS,
  writeStorageFlag,
  writeStorageJson,
  writeStorageString,
} from '@/services/storage';
import { useContactStore } from '@/store/useContactStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import {
  Conversation,
  Message,
  StorageStats,
} from '@/types/messaging';

interface MessagingState {
  conversations: Conversation[];
  messagesByConversation: Record<string, Message[]>;
  draftsByConversation: Record<string, string>;
  activeConversationId: string | null;
  lastOpenedConversationId: string | null;
  simulateNextFailure: boolean;
  hydrated: boolean;
  storageError: string | null;

  hydrate: () => Promise<void>;
  setActiveConversationId: (id: string | null) => void;
  clearLastOpenedConversation: () => Promise<void>;
  setSimulateNextFailure: (enabled: boolean) => void;
  setDraft: (conversationId: string, text: string) => void;
  clearDraft: (conversationId: string) => void;

  getOrCreateConversation: (contactId: string) => Promise<string>;
  sendMessage: (
    conversationId: string,
    payload: {
      text: string;
      imageUri?: string;
      mediaPersisted?: boolean;
      replyToId?: string;
    }
  ) => Promise<Message | null>;
  editMessage: (
    conversationId: string,
    messageId: string,
    newText: string
  ) => Promise<boolean>;
  retryMessage: (conversationId: string, messageId: string) => Promise<void>;
  triggerDemoReply: (
    conversationId: string,
    customText?: string
  ) => Promise<void>;
  deleteMessage: (conversationId: string, messageId: string) => Promise<void>;
  clearConversationMessages: (conversationId: string) => Promise<void>;
  markConversationRead: (conversationId: string) => Promise<void>;
  toggleUnread: (conversationId: string) => Promise<void>;
  togglePin: (conversationId: string) => Promise<void>;
  toggleArchive: (conversationId: string) => Promise<void>;
  toggleMute: (conversationId: string) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  clearChatHistory: () => Promise<void>;
  restoreSampleChats: () => Promise<void>;
  flushStateToStorage: () => Promise<void>;
  getStorageStats: () => Promise<StorageStats>;
  clearStorageError: () => void;
}

const inFlightMessageIds = new Set<string>();
const draftTimers = new Map<string, ReturnType<typeof setTimeout>>();

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isConversationArray(value: unknown): value is Conversation[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as Conversation).id === 'string' &&
        typeof (item as Conversation).contactId === 'string'
    )
  );
}

function isMessagesRecord(
  value: unknown
): value is Record<string, Message[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.values(value).every((arr) => Array.isArray(arr));
}

function isDraftsRecord(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.values(value).every((v) => typeof v === 'string');
}

function findContactName(contactId: string): string {
  const { localContacts, remoteContacts } = useContactStore.getState();
  const found =
    localContacts.find((c) => c.id === contactId) ??
    remoteContacts.find((c) => c.id === contactId);
  return found?.name ?? 'Pingline Contact';
}

export const useMessagingStore = create<MessagingState>((set, get) => ({
  conversations: [],
  messagesByConversation: {},
  draftsByConversation: {},
  activeConversationId: null,
  lastOpenedConversationId: null,
  simulateNextFailure: false,
  hydrated: false,
  storageError: null,

  clearStorageError: () => set({ storageError: null }),

  setSimulateNextFailure: (enabled) => set({ simulateNextFailure: enabled }),

  setActiveConversationId: (id) => {
    set({ activeConversationId: id });
    void writeStorageString(STORAGE_KEYS.LAST_CONVERSATION, id);
  },

  clearLastOpenedConversation: async () => {
    set({ lastOpenedConversationId: null });
    await writeStorageString(STORAGE_KEYS.LAST_CONVERSATION, null);
  },

  setDraft: (conversationId, text) => {
    const prev = get().draftsByConversation;
    const next = { ...prev };
    if (text.length === 0) {
      delete next[conversationId];
    } else {
      next[conversationId] = text;
    }
    set({ draftsByConversation: next });

    const existingTimer = draftTimers.get(conversationId);
    if (existingTimer) clearTimeout(existingTimer);
    draftTimers.set(
      conversationId,
      setTimeout(() => {
        draftTimers.delete(conversationId);
        void writeStorageJson(STORAGE_KEYS.DRAFTS, get().draftsByConversation);
      }, 250)
    );
  },

  clearDraft: (conversationId) => {
    const existingTimer = draftTimers.get(conversationId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      draftTimers.delete(conversationId);
    }
    const next = { ...get().draftsByConversation };
    if (conversationId in next) {
      delete next[conversationId];
      set({ draftsByConversation: next });
      void writeStorageJson(STORAGE_KEYS.DRAFTS, next);
    }
  },

  hydrate: async () => {
    const initialized = await readStorageFlag(STORAGE_KEYS.INITIALIZED);

    if (!initialized) {
      const seed = createSeedData();
      const [convRes, msgRes, draftRes] = await Promise.all([
        writeStorageJson(STORAGE_KEYS.CONVERSATIONS, seed.conversations),
        writeStorageJson(STORAGE_KEYS.MESSAGES, seed.messagesByConversation),
        writeStorageJson(STORAGE_KEYS.DRAFTS, {}),
      ]);
      await writeStorageFlag(STORAGE_KEYS.INITIALIZED, true);

      const err = convRes.error || msgRes.error || draftRes.error || null;
      set({
        conversations: seed.conversations,
        messagesByConversation: seed.messagesByConversation,
        draftsByConversation: {},
        lastOpenedConversationId: null,
        hydrated: true,
        storageError: err,
      });
      return;
    }

    const [conversationsRes, messagesRes, draftsRes, lastConvId] =
      await Promise.all([
        readStorageJson<Conversation[]>(
          STORAGE_KEYS.CONVERSATIONS,
          isConversationArray
        ),
        readStorageJson<Record<string, Message[]>>(
          STORAGE_KEYS.MESSAGES,
          isMessagesRecord
        ),
        readStorageJson<Record<string, string>>(
          STORAGE_KEYS.DRAFTS,
          isDraftsRecord
        ),
        readStorageString(STORAGE_KEYS.LAST_CONVERSATION),
      ]);

    const conversations =
      conversationsRes.ok && conversationsRes.data ? conversationsRes.data : [];

    const rawMessages =
      messagesRes.ok && messagesRes.data ? messagesRes.data : {};
    const recoveredMessages: Record<string, Message[]> = {};
    for (const [convId, list] of Object.entries(rawMessages)) {
      recoveredMessages[convId] = list.map((msg) =>
        msg.status === 'sending'
          ? {
              ...msg,
              status: 'failed',
              errorReason: 'Interrupted before local send completed.',
            }
          : msg
      );
    }

    const draftsByConversation =
      draftsRes.ok && draftsRes.data ? draftsRes.data : {};

    const validLastConv =
      lastConvId && conversations.some((c) => c.id === lastConvId)
        ? lastConvId
        : null;

    const error =
      conversationsRes.error || messagesRes.error || draftsRes.error || null;

    set({
      conversations,
      messagesByConversation: recoveredMessages,
      draftsByConversation,
      lastOpenedConversationId: validLastConv,
      hydrated: true,
      storageError: error,
    });
  },

  getOrCreateConversation: async (contactId) => {
    const existing = get().conversations.find((c) => c.contactId === contactId);
    if (existing) {
      if (existing.isArchived) {
        const updated = get().conversations.map((c) =>
          c.id === existing.id ? { ...c, isArchived: false } : c
        );
        set({ conversations: updated });
        await writeStorageJson(STORAGE_KEYS.CONVERSATIONS, updated);
      }
      return existing.id;
    }

    const now = Date.now();
    const newConversation: Conversation = {
      id: generateId('conv'),
      contactId,
      unreadCount: 0,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      createdAt: now,
      updatedAt: now,
    };

    const nextConversations = [newConversation, ...get().conversations];
    const nextMessages = {
      ...get().messagesByConversation,
      [newConversation.id]: [],
    };

    set({
      conversations: nextConversations,
      messagesByConversation: nextMessages,
    });

    const [convRes, msgRes] = await Promise.all([
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations),
      writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages),
    ]);

    const err = convRes.error || msgRes.error || null;
    if (err) set({ storageError: err });

    return newConversation.id;
  },

  sendMessage: async (conversationId, payload) => {
    const trimmedText = payload.text.trim();
    if (!trimmedText && !payload.imageUri) {
      return null;
    }

    const shouldFail = get().simulateNextFailure;
    if (shouldFail) {
      set({ simulateNextFailure: false });
    }

    get().clearDraft(conversationId);

    const now = Date.now();
    const message: Message = {
      id: generateId('msg'),
      conversationId,
      sender: 'me',
      text: trimmedText,
      imageUri: payload.imageUri,
      mediaPersisted: payload.mediaPersisted,
      replyToId: payload.replyToId,
      createdAt: now,
      status: 'sending',
    };

    inFlightMessageIds.add(message.id);

    const prevList = get().messagesByConversation[conversationId] ?? [];
    const nextMessages = {
      ...get().messagesByConversation,
      [conversationId]: [...prevList, message],
    };

    const nextConversations = get().conversations.map((conv) =>
      conv.id === conversationId
        ? { ...conv, updatedAt: now, isArchived: false }
        : conv
    );

    set({
      messagesByConversation: nextMessages,
      conversations: nextConversations,
    });

    await Promise.all([
      writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages),
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations),
    ]);

    await new Promise((resolve) => setTimeout(resolve, 480));
    inFlightMessageIds.delete(message.id);

    const currentList = get().messagesByConversation[conversationId] ?? [];
    if (!currentList.some((m) => m.id === message.id)) {
      return message;
    }

    const finalStatus = shouldFail ? 'failed' : 'sent';
    const finalizedList = currentList.map((m) =>
      m.id === message.id
        ? {
            ...m,
            status: finalStatus as Message['status'],
            errorReason: shouldFail
              ? 'Simulated local send failure'
              : undefined,
          }
        : m
    );

    const finalizedMessages = {
      ...get().messagesByConversation,
      [conversationId]: finalizedList,
    };

    set({ messagesByConversation: finalizedMessages });
    const writeRes = await writeStorageJson(
      STORAGE_KEYS.MESSAGES,
      finalizedMessages
    );
    if (!writeRes.ok && writeRes.error) {
      set({ storageError: writeRes.error });
    }

    if (!shouldFail && useSettingsStore.getState().settings.demoAutoReply) {
      setTimeout(() => {
        const stillExists = get().conversations.some(
          (c) => c.id === conversationId
        );
        if (stillExists) {
          void get().triggerDemoReply(conversationId);
        }
      }, 850);
    }

    return {
      ...message,
      status: finalStatus,
    };
  },

  editMessage: async (conversationId, messageId, newText) => {
    const trimmed = newText.trim();
    if (!trimmed) return false;

    const currentList = get().messagesByConversation[conversationId] ?? [];
    const target = currentList.find((m) => m.id === messageId);
    if (!target || target.sender !== 'me') return false;

    const updatedList = currentList.map((m) =>
      m.id === messageId
        ? { ...m, text: trimmed, editedAt: Date.now() }
        : m
    );

    const nextMessages = {
      ...get().messagesByConversation,
      [conversationId]: updatedList,
    };

    set({ messagesByConversation: nextMessages });
    const res = await writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages);
    if (!res.ok && res.error) {
      set({ storageError: res.error });
      return false;
    }
    return true;
  },

  retryMessage: async (conversationId, messageId) => {
    if (inFlightMessageIds.has(messageId)) {
      return;
    }

    const currentList = get().messagesByConversation[conversationId] ?? [];
    const target = currentList.find((m) => m.id === messageId);
    if (!target || target.status !== 'failed') {
      return;
    }

    inFlightMessageIds.add(messageId);
    const shouldFail = get().simulateNextFailure;
    if (shouldFail) {
      set({ simulateNextFailure: false });
    }

    const sendingList = currentList.map((m) =>
      m.id === messageId
        ? { ...m, status: 'sending' as const, errorReason: undefined }
        : m
    );

    const sendingMessages = {
      ...get().messagesByConversation,
      [conversationId]: sendingList,
    };
    set({ messagesByConversation: sendingMessages });

    await new Promise((resolve) => setTimeout(resolve, 460));
    inFlightMessageIds.delete(messageId);

    const latestList = get().messagesByConversation[conversationId] ?? [];
    if (!latestList.some((m) => m.id === messageId)) {
      return;
    }

    const nextStatus = shouldFail ? 'failed' : 'sent';
    const updatedList = latestList.map((m) =>
      m.id === messageId
        ? {
            ...m,
            status: nextStatus as Message['status'],
            errorReason: shouldFail
              ? 'Simulated local send failure'
              : undefined,
          }
        : m
    );

    const updatedMessages = {
      ...get().messagesByConversation,
      [conversationId]: updatedList,
    };

    set({ messagesByConversation: updatedMessages });
    await writeStorageJson(STORAGE_KEYS.MESSAGES, updatedMessages);
  },

  triggerDemoReply: async (conversationId, customText) => {
    const conv = get().conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const prevList = get().messagesByConversation[conversationId] ?? [];
    const replyIndex =
      prevList.filter((m) => m.isLocalDemo).length % DEMO_LOCAL_REPLIES.length;
    const now = Date.now();
    const replyText =
      customText?.trim() || DEMO_LOCAL_REPLIES[replyIndex];

    const demoMessage: Message = {
      id: generateId('msg'),
      conversationId,
      sender: 'them',
      text: replyText,
      createdAt: now,
      status: 'sent',
      isLocalDemo: true,
    };

    const isViewing = get().activeConversationId === conversationId;

    const nextMessages = {
      ...get().messagesByConversation,
      [conversationId]: [...prevList, demoMessage],
    };

    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId
        ? {
            ...c,
            updatedAt: now,
            unreadCount: isViewing ? 0 : c.unreadCount + 1,
          }
        : c
    );

    set({
      messagesByConversation: nextMessages,
      conversations: nextConversations,
    });

    await Promise.all([
      writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages),
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations),
    ]);

    if (!conv.isMuted) {
      const settings = useSettingsStore.getState().settings;
      await scheduleLocalMessageNotification({
        conversationId,
        contactName: findContactName(conv.contactId),
        messageBody: replyText,
        activeConversationId: get().activeConversationId,
        messageAlertsEnabled: settings.notifications.messageAlerts,
        showPreviews: settings.notifications.showPreviews,
        delaySeconds: 1,
      });
    }
  },

  deleteMessage: async (conversationId, messageId) => {
    const prevList = get().messagesByConversation[conversationId] ?? [];
    const target = prevList.find((m) => m.id === messageId);
    if (target?.imageUri && target.mediaPersisted) {
      deletePersistedMedia(target.imageUri);
    }

    const filtered = prevList
      .filter((m) => m.id !== messageId)
      .map((m) =>
        m.replyToId === messageId ? { ...m, replyToId: undefined } : m
      );

    const nextMessages = {
      ...get().messagesByConversation,
      [conversationId]: filtered,
    };

    const lastRemaining = filtered[filtered.length - 1];
    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId
        ? { ...c, updatedAt: lastRemaining ? lastRemaining.createdAt : c.createdAt }
        : c
    );

    set({
      messagesByConversation: nextMessages,
      conversations: nextConversations,
    });

    const [msgRes, convRes] = await Promise.all([
      writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages),
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations),
    ]);

    const err = msgRes.error || convRes.error || null;
    if (err) set({ storageError: err });
  },

  clearConversationMessages: async (conversationId) => {
    const existing = get().messagesByConversation[conversationId] ?? [];
    for (const msg of existing) {
      if (msg.imageUri && msg.mediaPersisted) {
        deletePersistedMedia(msg.imageUri);
      }
    }

    const nextMessages = {
      ...get().messagesByConversation,
      [conversationId]: [],
    };
    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId ? { ...c, unreadCount: 0 } : c
    );

    set({
      messagesByConversation: nextMessages,
      conversations: nextConversations,
    });

    await Promise.all([
      writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages),
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations),
    ]);
  },

  markConversationRead: async (conversationId) => {
    const target = get().conversations.find((c) => c.id === conversationId);
    if (!target || target.unreadCount === 0) {
      return;
    }

    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId ? { ...c, unreadCount: 0 } : c
    );

    set({ conversations: nextConversations });
    await writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations);
  },

  toggleUnread: async (conversationId) => {
    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId
        ? { ...c, unreadCount: c.unreadCount > 0 ? 0 : 1 }
        : c
    );
    set({ conversations: nextConversations });
    await writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations);
  },

  togglePin: async (conversationId) => {
    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId ? { ...c, isPinned: !c.isPinned } : c
    );
    set({ conversations: nextConversations });
    await writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations);
  },

  toggleArchive: async (conversationId) => {
    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId
        ? {
            ...c,
            isArchived: !c.isArchived,
            isPinned: c.isArchived ? c.isPinned : false,
          }
        : c
    );
    set({ conversations: nextConversations });
    await writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations);
  },

  toggleMute: async (conversationId) => {
    const nextConversations = get().conversations.map((c) =>
      c.id === conversationId ? { ...c, isMuted: !c.isMuted } : c
    );
    set({ conversations: nextConversations });
    await writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations);
  },

  deleteConversation: async (conversationId) => {
    const existing = get().messagesByConversation[conversationId] ?? [];
    for (const msg of existing) {
      if (msg.imageUri && msg.mediaPersisted) {
        deletePersistedMedia(msg.imageUri);
      }
    }

    const nextConversations = get().conversations.filter(
      (c) => c.id !== conversationId
    );
    const nextMessages = { ...get().messagesByConversation };
    delete nextMessages[conversationId];

    const nextDrafts = { ...get().draftsByConversation };
    delete nextDrafts[conversationId];

    set({
      conversations: nextConversations,
      messagesByConversation: nextMessages,
      draftsByConversation: nextDrafts,
      activeConversationId:
        get().activeConversationId === conversationId
          ? null
          : get().activeConversationId,
    });

    const [convRes, msgRes, draftRes] = await Promise.all([
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, nextConversations),
      writeStorageJson(STORAGE_KEYS.MESSAGES, nextMessages),
      writeStorageJson(STORAGE_KEYS.DRAFTS, nextDrafts),
    ]);

    const err = convRes.error || msgRes.error || draftRes.error || null;
    if (err) set({ storageError: err });
  },

  clearChatHistory: async () => {
    for (const list of Object.values(get().messagesByConversation)) {
      for (const msg of list) {
        if (msg.imageUri && msg.mediaPersisted) {
          deletePersistedMedia(msg.imageUri);
        }
      }
    }

    set({
      conversations: [],
      messagesByConversation: {},
      draftsByConversation: {},
      activeConversationId: null,
      lastOpenedConversationId: null,
    });

    const [convRes, msgRes, draftRes] = await Promise.all([
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, []),
      writeStorageJson(STORAGE_KEYS.MESSAGES, {}),
      writeStorageJson(STORAGE_KEYS.DRAFTS, {}),
      writeStorageString(STORAGE_KEYS.LAST_CONVERSATION, null),
    ]);

    const err = convRes.error || msgRes.error || draftRes.error || null;
    if (err) set({ storageError: err });
  },

  restoreSampleChats: async () => {
    const seed = createSeedData();
    await useContactStore.getState().restoreSeedLocalContacts();

    set({
      conversations: seed.conversations,
      messagesByConversation: seed.messagesByConversation,
      draftsByConversation: {},
      simulateNextFailure: false,
    });

    await Promise.all([
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, seed.conversations),
      writeStorageJson(STORAGE_KEYS.MESSAGES, seed.messagesByConversation),
      writeStorageJson(STORAGE_KEYS.DRAFTS, {}),
    ]);
  },

  flushStateToStorage: async () => {
    const {
      conversations,
      messagesByConversation,
      draftsByConversation,
      activeConversationId,
    } = get();

    for (const timer of draftTimers.values()) {
      clearTimeout(timer);
    }
    draftTimers.clear();

    await Promise.all([
      writeStorageJson(STORAGE_KEYS.CONVERSATIONS, conversations),
      writeStorageJson(STORAGE_KEYS.MESSAGES, messagesByConversation),
      writeStorageJson(STORAGE_KEYS.DRAFTS, draftsByConversation),
      writeStorageString(STORAGE_KEYS.LAST_CONVERSATION, activeConversationId),
    ]);
  },

  getStorageStats: async () => {
    const { conversations, messagesByConversation, draftsByConversation } =
      get();
    const { localContacts, remoteContacts } = useContactStore.getState();
    const allMessages = Object.values(messagesByConversation).flat();
    const mediaCount = allMessages.filter((m) => Boolean(m.imageUri)).length;
    const totalBytes = await measureStoredBytes();

    return {
      conversationCount: conversations.length,
      archivedCount: conversations.filter((c) => c.isArchived).length,
      messageCount: allMessages.length,
      mediaCount,
      draftCount: Object.keys(draftsByConversation).length,
      localContactCount: localContacts.length,
      remoteContactCount: remoteContacts.length,
      totalBytes,
    };
  },
}));
