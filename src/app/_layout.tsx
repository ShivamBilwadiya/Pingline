import * as Notifications from 'expo-notifications';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  AppState,
  type AppStateStatus,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAppTheme } from '@/hooks/useAppTheme';
import { configureNotificationHandler } from '@/services/notificationService';
import { hydrateAllStores } from '@/store/hydrate';
import { useContactStore } from '@/store/useContactStore';
import { useMessagingStore } from '@/store/useMessagingStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useSettingsStore } from '@/store/useSettingsStore';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useAppTheme();
  const router = useRouter();

  const settingsHydrated = useSettingsStore((s) => s.hydrated);
  const profileHydrated = useProfileStore((s) => s.hydrated);
  const contactsHydrated = useContactStore((s) => s.hydrated);
  const messagingHydrated = useMessagingStore((s) => s.hydrated);
  const lastOpenedConversationId = useMessagingStore(
    (s) => s.lastOpenedConversationId
  );

  const isReady =
    settingsHydrated &&
    profileHydrated &&
    contactsHydrated &&
    messagingHydrated;

  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const restoredInitialRouteRef = useRef(false);
  const handledNotificationIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    configureNotificationHandler(
      () => useMessagingStore.getState().activeConversationId
    );
    void hydrateAllStores();
  }, []);

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const prevState = appStateRef.current;
        appStateRef.current = nextState;

        if (
          prevState === 'active' &&
          (nextState === 'background' || nextState === 'inactive')
        ) {
          void useMessagingStore.getState().flushStateToStorage();
        }
      }
    );

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!isReady || Platform.OS === 'web') return;

    const handleNotificationResponse = (
      response: Notifications.NotificationResponse | null
    ) => {
      if (!response) return;
      const identifier = response.notification.request.identifier;
      if (handledNotificationIdsRef.current.has(identifier)) return;

      const convId = response.notification.request.content.data?.conversationId;
      if (typeof convId !== 'string' || !convId) return;

      const exists = useMessagingStore
        .getState()
        .conversations.some((c) => c.id === convId);
      if (!exists) return;

      handledNotificationIdsRef.current.add(identifier);
      restoredInitialRouteRef.current = true;
      void useMessagingStore.getState().markConversationRead(convId);
      router.push(`/chat/${convId}`);
    };

    void Notifications.getLastNotificationResponseAsync()
      .then(handleNotificationResponse)
      .catch(() => {});

    const sub = Notifications.addNotificationResponseReceivedListener(
      handleNotificationResponse
    );

    return () => {
      sub.remove();
    };
  }, [isReady, router]);

  useEffect(() => {
    if (!isReady || restoredInitialRouteRef.current) return;
    restoredInitialRouteRef.current = true;

    if (lastOpenedConversationId) {
      const exists = useMessagingStore
        .getState()
        .conversations.some((c) => c.id === lastOpenedConversationId);
      if (exists) {
        router.push(`/chat/${lastOpenedConversationId}`);
      } else {
        void useMessagingStore.getState().clearLastOpenedConversation();
      }
    }
  }, [isReady, lastOpenedConversationId, router]);

  const navTheme = useMemo(() => {
    const base = theme.mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.accent,
        background: theme.background,
        card: theme.surface,
        text: theme.text,
        border: theme.border,
        notification: theme.accent,
      },
    };
  }, [theme]);

  return (
    <GestureHandlerRootView
      style={[styles.root, { backgroundColor: theme.background }]}
    >
      <SafeAreaProvider>
        <ThemeProvider value={navTheme}>
          <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
          {!isReady ? (
            <View
              style={[
                styles.loadingContainer,
                { backgroundColor: theme.background },
              ]}
            >
              <ActivityIndicator size="small" color={theme.accent} />
              <Text
                style={[styles.loadingText, { color: theme.textSecondary }]}
              >
                Loading Pingline
              </Text>
            </View>
          ) : (
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.background },
                animation: 'slide_from_right',
                gestureEnabled: true,
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
              <Stack.Screen name="chat/[id]" />
              <Stack.Screen name="contact/[id]" />
              <Stack.Screen name="shared-media/[id]" />
              <Stack.Screen name="profile" />
              <Stack.Screen name="archived" />
              <Stack.Screen name="demo" />
              <Stack.Screen
                name="new-chat"
                options={{
                  presentation: 'modal',
                  animation: 'slide_from_bottom',
                }}
              />
            </Stack>
          )}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
