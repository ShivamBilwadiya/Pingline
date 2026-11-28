export type ThemeMode = 'light' | 'dark' | 'system';

export type MessageStatus = 'sending' | 'sent' | 'failed';

export type MessageSender = 'me' | 'them';

export type ContactSource = 'local' | 'remote';

export interface Contact {
  id: string;
  name: string;
  username: string;
  avatarUri: string | null;
  avatarTone: string;
  about: string;
  isOnline: boolean;
  lastSeenAt: number;
  source: ContactSource;
  email?: string;
  company?: string;
  city?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: MessageSender;
  text: string;
  imageUri?: string;
  mediaPersisted?: boolean;
  replyToId?: string;
  editedAt?: number;
  createdAt: number;
  status: MessageStatus;
  errorReason?: string;
  isLocalDemo?: boolean;
}

export interface Conversation {
  id: string;
  contactId: string;
  unreadCount: number;
  isPinned: boolean;
  isArchived: boolean;
  isMuted: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface UserProfile {
  id: string;
  displayName: string;
  username: string;
  about: string;
  avatarUri: string | null;
}

export interface NotificationSettings {
  messageAlerts: boolean;
  showPreviews: boolean;
}

export interface AppSettings {
  themeMode: ThemeMode;
  notifications: NotificationSettings;
  hapticsEnabled: boolean;
  demoAutoReply: boolean;
}

export interface StorageStats {
  conversationCount: number;
  archivedCount: number;
  messageCount: number;
  mediaCount: number;
  draftCount: number;
  localContactCount: number;
  remoteContactCount: number;
  totalBytes: number;
}
