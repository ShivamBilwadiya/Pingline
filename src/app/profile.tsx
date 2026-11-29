import { Camera, Check, Trash2 } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Avatar } from '@/components/Avatar';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Radii, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
} from '@/services/haptics';
import {
  deletePersistedMedia,
  persistPickedImage,
  pickImageFromGallery,
} from '@/services/mediaService';
import { useProfileStore } from '@/store/useProfileStore';

export default function ProfileScreen() {
  const theme = useAppTheme();
  const profile = useProfileStore((s) => s.profile);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [about, setAbout] = useState(profile.about);
  const [avatarUri, setAvatarUri] = useState<string | null>(profile.avatarUri);
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = setTimeout(() => setSavedNotice(false), 2000);
    return () => clearTimeout(timer);
  }, [savedNotice]);

  const sanitizedUsername = username
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');

  const hasChanges =
    displayName.trim() !== profile.displayName ||
    sanitizedUsername !== profile.username ||
    about.trim() !== profile.about ||
    avatarUri !== profile.avatarUri;

  const handlePickPhoto = async () => {
    triggerLightHaptic();
    const outcome = await pickImageFromGallery({
      purpose:
        'Pingline needs access to your photo library so you can select and crop a local profile picture.',
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (outcome.status === 'selected') {
      setAvatarUri(outcome.uri);
    } else if (outcome.status === 'error') {
      Alert.alert('Profile Photo', outcome.message);
    }
  };

  const handleSave = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setValidationError('Display name cannot be empty.');
      return;
    }
    if (!sanitizedUsername) {
      setValidationError(
        'Username must contain letters, numbers, or underscores.'
      );
      return;
    }

    setValidationError(null);

    let nextAvatarUri = avatarUri;
    if (avatarUri && avatarUri !== profile.avatarUri) {
      const persisted = await persistPickedImage(avatarUri, 'avatar');
      nextAvatarUri = persisted.uri;
      if (profile.avatarUri) {
        deletePersistedMedia(profile.avatarUri);
      }
    } else if (!avatarUri && profile.avatarUri) {
      deletePersistedMedia(profile.avatarUri);
    }

    const ok = await updateProfile({
      displayName: trimmedName,
      username: sanitizedUsername,
      about: about.trim(),
      avatarUri: nextAvatarUri,
    });

    if (ok) {
      triggerSuccessHaptic();
      setAvatarUri(nextAvatarUri);
      setUsername(sanitizedUsername);
      setSavedNotice(true);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScreenHeader title="Profile" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarSection}>
          <Pressable
            onPress={() => void handlePickPhoto()}
            style={styles.avatarTap}
          >
            <Avatar
              name={displayName || profile.displayName}
              uri={avatarUri}
              size={96}
            />
            <View
              style={[
                styles.cameraBadge,
                {
                  backgroundColor: theme.accent,
                  borderColor: theme.background,
                },
              ]}
            >
              <Camera size={15} color="#FFFFFF" strokeWidth={2.2} />
            </View>
          </Pressable>

          <View style={styles.photoActions}>
            <Pressable
              onPress={() => void handlePickPhoto()}
              style={({ pressed }) => [
                styles.photoBtn,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[styles.photoBtnText, { color: theme.accent }]}>
                Select Photo
              </Text>
            </Pressable>

            {avatarUri ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setAvatarUri(null);
                }}
                style={({ pressed }) => [
                  styles.photoBtn,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Trash2 size={14} color={theme.danger} strokeWidth={2} />
                <Text style={[styles.photoBtnText, { color: theme.danger }]}>
                  Remove
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          DISPLAY NAME
        </Text>
        <TextInput
          value={displayName}
          onChangeText={(val) => {
            setDisplayName(val);
            if (validationError) setValidationError(null);
          }}
          placeholder="Your name"
          placeholderTextColor={theme.textTertiary}
          maxLength={48}
          style={[
            styles.input,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />

        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          USERNAME
        </Text>
        <View
          style={[
            styles.usernameShell,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={[styles.atPrefix, { color: theme.textSecondary }]}>
            @
          </Text>
          <TextInput
            value={username}
            onChangeText={(val) => {
              setUsername(val);
              if (validationError) setValidationError(null);
            }}
            placeholder="username"
            placeholderTextColor={theme.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={32}
            style={[styles.usernameInput, { color: theme.text }]}
          />
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
          ABOUT
        </Text>
        <TextInput
          value={about}
          onChangeText={setAbout}
          placeholder="Add a short status or bio"
          placeholderTextColor={theme.textTertiary}
          multiline
          maxLength={140}
          textAlignVertical="top"
          style={[
            styles.input,
            styles.aboutInput,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />

        {validationError ? (
          <Text style={[styles.errorText, { color: theme.danger }]}>
            {validationError}
          </Text>
        ) : null}

        {savedNotice ? (
          <View
            style={[
              styles.savedBanner,
              {
                backgroundColor: theme.accentMuted,
                borderColor: theme.border,
              },
            ]}
          >
            <Check size={16} color={theme.accent} strokeWidth={2.2} />
            <Text style={[styles.savedText, { color: theme.accent }]}>
              Profile saved on device
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={() => void handleSave()}
          disabled={!hasChanges}
          style={({ pressed }) => [
            styles.saveButton,
            {
              backgroundColor: hasChanges
                ? theme.accent
                : theme.surfaceSecondary,
              opacity: pressed && hasChanges ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.saveButtonText,
              { color: hasChanges ? theme.accentText : theme.textTertiary },
            ]}
          >
            Save Profile
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxxl,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  avatarTap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    marginTop: Spacing.md,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  photoBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  fieldLabel: {
    ...Typography.sectionLabel,
    marginBottom: Spacing.xs + 2,
    marginLeft: Spacing.xs,
  },
  input: {
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: Spacing.lg,
  },
  usernameShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  atPrefix: {
    fontSize: 15,
    fontWeight: '500',
    marginRight: 2,
  },
  usernameInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 15,
  },
  aboutInput: {
    minHeight: 88,
    paddingTop: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.md,
    marginLeft: Spacing.xs,
  },
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: Spacing.md,
  },
  savedText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
