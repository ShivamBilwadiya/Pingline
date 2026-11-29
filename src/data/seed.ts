import { AvatarTones } from '@/constants/theme';
import {
  AppSettings,
  Contact,
  Conversation,
  Message,
  UserProfile,
} from '@/types/messaging';

export const DEFAULT_PROFILE: UserProfile = {
  id: 'user-me',
  displayName: 'Alex Mercer',
  username: 'alexmercer',
  about: 'Available for design and engineering notes.',
  avatarUri: null,
};

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'system',
  notifications: {
    messageAlerts: true,
    showPreviews: true,
  },
  hapticsEnabled: true,
  demoAutoReply: false,
};

export function createSeedData(now = Date.now()): {
  contacts: Contact[];
  conversations: Conversation[];
  messagesByConversation: Record<string, Message[]>;
} {
  const min = 60 * 1000;
  const hour = 60 * min;
  const day = 24 * hour;

  const contacts: Contact[] = [
    {
      id: 'contact-maya',
      name: 'Maya Lin',
      username: 'maya_lin',
      avatarUri: null,
      avatarTone: AvatarTones.indigo,
      about: 'Product Designer. Focused on typography and mobile ergonomics.',
      isOnline: true,
      lastSeenAt: now,
      source: 'local',
    },
    {
      id: 'contact-daniel',
      name: 'Daniel Brooks',
      username: 'dbrooks',
      avatarUri: null,
      avatarTone: AvatarTones.slate,
      about: 'Mobile systems engineer. Keeping builds fast and diffs small.',
      isOnline: true,
      lastSeenAt: now,
      source: 'local',
    },
    {
      id: 'contact-priya',
      name: 'Priya Nair',
      username: 'priya_nair',
      avatarUri: null,
      avatarTone: AvatarTones.teal,
      about: 'Distributed systems and weekend trail running.',
      isOnline: false,
      lastSeenAt: now - 28 * min,
      source: 'local',
    },
    {
      id: 'contact-elena',
      name: 'Elena Vance',
      username: 'elenavance',
      avatarUri: null,
      avatarTone: AvatarTones.plum,
      about: 'Editorial lead. Reviewing release notes and product copy.',
      isOnline: true,
      lastSeenAt: now,
      source: 'local',
    },
    {
      id: 'contact-lucas',
      name: 'Lucas Meyer',
      username: 'lucasmeyer',
      avatarUri: null,
      avatarTone: AvatarTones.steel,
      about: 'Research and prototyping in Zurich.',
      isOnline: false,
      lastSeenAt: now - 3 * hour,
      source: 'local',
    },
    {
      id: 'contact-kenji',
      name: 'Kenji Sato',
      username: 'ksato',
      avatarUri: null,
      avatarTone: AvatarTones.stone,
      about: 'Industrial design and hardware enclosures.',
      isOnline: false,
      lastSeenAt: now - 1 * day,
      source: 'local',
    },
  ];

  const conversations: Conversation[] = [
    {
      id: 'conv-daniel',
      contactId: 'contact-daniel',
      unreadCount: 2,
      isPinned: true,
      isArchived: false,
      isMuted: false,
      createdAt: now - 5 * day,
      updatedAt: now - 12 * min,
    },
    {
      id: 'conv-maya',
      contactId: 'contact-maya',
      unreadCount: 0,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      createdAt: now - 4 * day,
      updatedAt: now - 45 * min,
    },
    {
      id: 'conv-elena',
      contactId: 'contact-elena',
      unreadCount: 1,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      createdAt: now - 3 * day,
      updatedAt: now - 3 * hour,
    },
    {
      id: 'conv-priya',
      contactId: 'contact-priya',
      unreadCount: 0,
      isPinned: false,
      isArchived: false,
      isMuted: true,
      createdAt: now - 6 * day,
      updatedAt: now - 1 * day - 2 * hour,
    },
    {
      id: 'conv-lucas',
      contactId: 'contact-lucas',
      unreadCount: 0,
      isPinned: false,
      isArchived: false,
      isMuted: false,
      createdAt: now - 7 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'conv-kenji',
      contactId: 'contact-kenji',
      unreadCount: 0,
      isPinned: false,
      isArchived: true,
      isMuted: false,
      createdAt: now - 10 * day,
      updatedAt: now - 5 * day,
    },
  ];

  const messagesByConversation: Record<string, Message[]> = {
    'conv-daniel': [
      {
        id: 'msg-d1',
        conversationId: 'conv-daniel',
        sender: 'me',
        text: 'Did the keyboard avoiding layout hold up on Android?',
        createdAt: now - 2 * hour,
        status: 'sent',
      },
      {
        id: 'msg-d2',
        conversationId: 'conv-daniel',
        sender: 'them',
        text: 'Yes, tested on Pixel 8 and iPhone 15 Pro. Input bar stays anchored without overlapping the last bubble.',
        createdAt: now - 1 * hour,
        status: 'sent',
      },
      {
        id: 'msg-d3',
        conversationId: 'conv-daniel',
        sender: 'them',
        text: 'Also pushed the updated gesture threshold for swipe-to-archive.',
        createdAt: now - 16 * min,
        status: 'sent',
      },
      {
        id: 'msg-d4',
        conversationId: 'conv-daniel',
        sender: 'them',
        text: 'Let me know once you review the diff.',
        createdAt: now - 12 * min,
        status: 'sent',
      },
    ],
    'conv-maya': [
      {
        id: 'msg-m1',
        conversationId: 'conv-maya',
        sender: 'them',
        text: 'I tightened the row padding in the chat list from 16 to 14 vertically. Feels much cleaner.',
        createdAt: now - 3 * hour,
        status: 'sent',
      },
      {
        id: 'msg-m2',
        conversationId: 'conv-maya',
        sender: 'me',
        text: 'Agreed. Having 48px avatars with a 12px horizontal gap gives the preview text room to breathe.',
        createdAt: now - 2 * hour,
        status: 'sent',
      },
      {
        id: 'msg-m3',
        conversationId: 'conv-maya',
        sender: 'them',
        text: 'Dark charcoal surfaces look balanced too. Ready for final pass whenever you are.',
        createdAt: now - 50 * min,
        status: 'sent',
      },
      {
        id: 'msg-m4',
        conversationId: 'conv-maya',
        sender: 'me',
        text: 'Perfect, I will verify both light and dark modes this evening.',
        createdAt: now - 45 * min,
        status: 'sent',
      },
    ],
    'conv-elena': [
      {
        id: 'msg-e1',
        conversationId: 'conv-elena',
        sender: 'me',
        text: 'Sent over the updated release checklist.',
        createdAt: now - 5 * hour,
        status: 'sent',
      },
      {
        id: 'msg-e2',
        conversationId: 'conv-elena',
        sender: 'them',
        text: 'Reviewed everything. Two minor wording edits in the privacy summary, otherwise good to publish.',
        createdAt: now - 3 * hour,
        status: 'sent',
      },
    ],
    'conv-priya': [
      {
        id: 'msg-p1',
        conversationId: 'conv-priya',
        sender: 'them',
        text: 'Are we still on for the ridge trail Saturday at 7:30?',
        createdAt: now - 1 * day - 4 * hour,
        status: 'sent',
      },
      {
        id: 'msg-p2',
        conversationId: 'conv-priya',
        sender: 'me',
        text: 'Count me in. Bringing extra water and the offline topo map.',
        createdAt: now - 1 * day - 2 * hour,
        status: 'sent',
      },
    ],
    'conv-lucas': [
      {
        id: 'msg-l1',
        conversationId: 'conv-lucas',
        sender: 'them',
        text: 'Shared the local-first storage notes. Keeping normalized message dictionaries avoids stale preview bugs.',
        createdAt: now - 2 * day - 1 * hour,
        status: 'sent',
      },
      {
        id: 'msg-l2',
        conversationId: 'conv-lucas',
        sender: 'me',
        text: 'That matches what we ended up adopting. Much easier to keep unread counts accurate.',
        createdAt: now - 2 * day,
        status: 'sent',
      },
    ],
    'conv-kenji': [
      {
        id: 'msg-k1',
        conversationId: 'conv-kenji',
        sender: 'them',
        text: 'The anodized aluminum samples arrived from the workshop.',
        createdAt: now - 5 * day - 2 * hour,
        status: 'sent',
      },
      {
        id: 'msg-k2',
        conversationId: 'conv-kenji',
        sender: 'me',
        text: 'Great, we will inspect the matte finish on Monday.',
        createdAt: now - 5 * day,
        status: 'sent',
      },
    ],
  };

  return { contacts, conversations, messagesByConversation };
}

export const DEMO_LOCAL_REPLIES = [
  'Got it. Saving this note locally for our next review.',
  'Sounds good. Everything looks aligned on my end.',
  'Thanks for the update. Let me know if you want to adjust anything else.',
  'Received. I will follow up with the next set of details shortly.',
];
