# Pingline

Pingline is a minimal, local-first mobile messaging application built with Expo, React Native, TypeScript, Expo Router, Zustand, and AsyncStorage.

All conversations, messages, drafts, media references, user profile fields, and preferences are persisted locally on the device. Sample directory contacts are fetched from a public REST API (`jsonplaceholder.typicode.com/users`) and kept strictly separate from locally seeded contacts and messaging data. Message sending and incoming replies are simulated locally on-device with no custom backend or remote messaging server.

---

## Features

### Chats (`src/app/(tabs)/index.tsx`)
- Pinned-first conversation list sorted by recent activity (`FlatList`)
- Unread message count badges, online status indicators, and unsent `Draft:` previews
- Swipe right to pin or unpin; swipe left to archive or delete (`ReanimatedSwipeable`)
- Long-press action sheet (Pin/Unpin, Mark Read/Unread, Mute/Unmute, Archive, Delete)
- Global search across conversation contacts and message text with highlighted snippets and direct jump-to-message navigation
- Archived conversations screen (`src/app/archived.tsx`) and modal new-conversation picker (`src/app/new-chat.tsx`)

### Individual Chat (`src/app/chat/[id].tsx`)
- Contact header with online/last-seen status and contact profile link
- Inverted scrollable message history with date separators and an `Unread Messages` divider
- Outgoing message lifecycle (`Sending` -> `Sent` -> `Failed`) with inline and menu `Retry` actions guarded against duplicate sends
- Reply-to-message quoting with tappable previews that scroll to the original message
- Edit outgoing messages (`Edited` indicator), copy message text to clipboard, and delete messages with confirmation
- In-chat message search bar with match count, previous/next navigation, text highlighting, and automatic scrolling
- Persistent per-conversation drafts across tab switches, backgrounding, and restarts
- Keyboard-aware composer with image attachment preview and cancellation

### Contacts & Contact Profile (`src/app/(tabs)/contacts.tsx`, `src/app/contact/[id].tsx`, `src/app/shared-media/[id].tsx`)
- Fetches sample contacts from `https://jsonplaceholder.typicode.com/users` using `fetch` with `AbortController` cancellation on unmount, payload validation, and empty-response handling
- Separates `Remote` API contacts from `Local` demo contacts with filter chips (`All`, `Remote API`, `Local Demo`)
- Loading spinner, error banner/state with `Retry`, and explicit cached offline fallback notice when unreachable
- Contact details screen with bio, remote metadata, mute/pin/archive/delete controls, and a 3-column Shared Media gallery with full-screen viewer and missing/deleted file fallback

### Profile, Settings & Developer Demo Mode
- **Profile (`src/app/profile.tsx`)**: Editable display name, `@username`, about text, and gallery avatar selection
- **Settings (`src/app/(tabs)/settings.tsx`)**: `Light`, `Dark`, and `System` themes, notification and preview toggles, haptic feedback toggle, privacy information, live AsyncStorage breakdown, restore sample conversations, clear chat history, and About Pingline
- **Developer & Demo Mode (`src/app/demo.tsx`)**: Isolated under **Settings -> Developer & Demo Mode** for simulating incoming messages, arming/triggering outgoing send failures, testing retry, scheduling 3-second test notifications, toggling offline API simulation, opening empty conversations, and resetting demo data

---

## Technology Stack

- **Framework**: Expo (`~58.1.0`), React Native (`0.88.1`), React (`19.3.0`), TypeScript (`~6.0.3`)
- **Navigation**: Expo Router (`~58.0.33`) with native Stack and Bottom Tabs
- **State & Storage**: Zustand (`^5.1.0`), `@react-native-async-storage/async-storage` (`2.2.0`), `expo-file-system` (`~58.0.15`)
- **UI & Interactions**: `lucide-react-native`, `react-native-reanimated`, `react-native-gesture-handler`, `react-native-safe-area-context`, `expo-image`, `expo-haptics`, `expo-clipboard`
- **Hardware & System**: `expo-image-picker`, `expo-notifications`

---

## Project Structure

```text
src/
  app/
    _layout.tsx                 # Root Stack, hydration, AppState listener, notification deep links
    (tabs)/
      _layout.tsx               # Bottom tabs: Chats, Contacts, Settings
      index.tsx                 # Chats list & global message search
      contacts.tsx              # Remote API + local demo contacts
      settings.tsx              # Theme, preferences, privacy, storage, developer link
    chat/[id].tsx               # Individual conversation screen
    contact/[id].tsx            # Contact profile details
    shared-media/[id].tsx       # 3-column shared media gallery
    profile.tsx                 # Editable local user profile
    archived.tsx                # Archived conversations
    new-chat.tsx                # New conversation modal picker
    demo.tsx                    # Isolated Developer & Demo Mode tools
  components/                   # Reusable UI components
  constants/theme.ts            # Light/dark palettes, spacing, radii, typography
  data/seed.ts                  # First-launch demo contacts, conversations, messages
  hooks/useAppTheme.ts          # Active theme resolver
  services/
    contactApi.ts               # JSONPlaceholder REST client with AbortController
    mediaService.ts             # Gallery permissions, validation, document-dir copy
    notificationService.ts      # Local notification scheduling & suppression
    storage.ts                  # Centralized AsyncStorage JSON helpers
    haptics.ts                  # Preference-aware haptic feedback
  store/                        # Zustand stores (messaging, contacts, profile, settings)
  types/messaging.ts            # TypeScript data models
  utils/formatTime.ts           # Date, timestamp, and byte formatters
```

---

## Persistence, Lifecycle & Hardware Notes

- **AsyncStorage Keys (`src/services/storage.ts`)**: All persistent keys use `JSON.stringify` / `JSON.parse` with validation (`@pingline/initialized_v1`, `@pingline/contacts`, `@pingline/remote_contacts_cache`, `@pingline/conversations`, `@pingline/messages`, `@pingline/drafts`, `@pingline/last_conversation`, `@pingline/profile`, `@pingline/settings`). Initial demo data is seeded only on first launch.
- **Media Persistence (`src/services/mediaService.ts`)**: Gallery permission is requested only when attaching a photo or selecting a profile picture, with an explanatory rationale and graceful handling for denied, revoked (`Open Settings`), canceled, or invalid files. Selected images are copied into `Paths.document/pingline_media/` so attachments persist across cache cleanups and restarts.
- **Notifications (`src/services/notificationService.ts`)**: Schedules local demo notifications with `conversationId` payload, suppresses redundant alerts when the target chat is already open in the foreground, deduplicates rapid triggers, and navigates directly to `/chat/[id]` on tap.
- **AppState (`src/app/_layout.tsx`)**: Flushes pending drafts, messages, conversations, and `activeConversationId` when the app transitions to `background` or `inactive`, and restores the active thread on cold start if the app was closed inside a conversation.

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Install and Run Locally

```bash
npm install
npx expo start
```

### Verification Commands

```bash
npx tsc --noEmit
npx eslint src
npx expo-doctor
```

### Building an Android APK with EAS

The project includes `eas.json` with a `preview` profile configured to output a standalone `.apk`:

```bash
npx eas-cli@latest build --platform android --profile preview
```

---

## Local Simulation Notice

Pingline does not use a backend server, Firebase, Supabase, or remote push service. Outgoing message delivery (`Sending` -> `Sent` -> `Failed`), retries, auto-replies, and test notifications are simulated locally on-device for demonstration and testing purposes.
