import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';

export type MediaPickOutcome =
  | { status: 'selected'; uri: string; persisted: boolean }
  | { status: 'canceled' }
  | { status: 'denied'; canAskAgain: boolean; message: string }
  | { status: 'error'; message: string };

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
  'gif',
]);

function extractExtension(uri: string, mimeType?: string | null): string {
  if (mimeType && mimeType.startsWith('image/')) {
    const sub = mimeType.split('/')[1]?.toLowerCase();
    if (sub === 'jpeg') return 'jpg';
    if (sub && ALLOWED_IMAGE_EXTENSIONS.has(sub)) return sub;
  }
  const clean = uri.split('?')[0] ?? '';
  const dotIdx = clean.lastIndexOf('.');
  if (dotIdx !== -1) {
    const ext = clean.slice(dotIdx + 1).toLowerCase();
    if (ALLOWED_IMAGE_EXTENSIONS.has(ext)) return ext;
  }
  return 'jpg';
}

function isSupportedImageAsset(asset: ImagePicker.ImagePickerAsset): boolean {
  if (!asset.uri || asset.uri.trim().length === 0) {
    return false;
  }
  if (asset.mimeType && !asset.mimeType.startsWith('image/')) {
    return false;
  }
  if (
    typeof asset.width === 'number' &&
    typeof asset.height === 'number' &&
    (asset.width <= 0 || asset.height <= 0)
  ) {
    return false;
  }
  return true;
}

function confirmPermissionRationale(purposeText: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Photo Library Access', purposeText, [
      { text: 'Not Now', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Continue', onPress: () => resolve(true) },
    ]);
  });
}

function showDeniedAlert(canAskAgain: boolean, purposeText: string): void {
  if (canAskAgain) {
    Alert.alert(
      'Permission Needed',
      `${purposeText} You can grant access next time you select an image.`
    );
    return;
  }

  Alert.alert(
    'Photo Access Disabled',
    'Photo library permission has been revoked for Pingline. Enable Photos access in device Settings to select images.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open Settings',
        onPress: () => {
          void Linking.openSettings();
        },
      },
    ]
  );
}

export async function persistPickedImage(
  temporaryUri: string,
  prefix: 'chat' | 'avatar'
): Promise<{ uri: string; persisted: boolean }> {
  if (Platform.OS === 'web') {
    return { uri: temporaryUri, persisted: false };
  }

  try {
    const mediaDir = new Directory(Paths.document, 'pingline_media');
    if (!mediaDir.exists) {
      mediaDir.create({ intermediates: true, idempotent: true });
    }

    const ext = extractExtension(temporaryUri);
    const filename = `${prefix}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    const sourceFile = new File(temporaryUri);
    const destinationFile = new File(mediaDir, filename);
    await sourceFile.copy(destinationFile, { overwrite: true });

    if (destinationFile.exists) {
      return { uri: destinationFile.uri, persisted: true };
    }
    return { uri: temporaryUri, persisted: false };
  } catch {
    // Fallback cleanly to temporary URI if copy fails
    return { uri: temporaryUri, persisted: false };
  }
}

export function deletePersistedMedia(uri?: string | null): void {
  if (!uri || Platform.OS === 'web') return;
  try {
    if (!uri.includes('pingline_media')) return;
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Non-fatal cleanup
  }
}

export async function pickImageFromGallery(options: {
  purpose: string;
  allowsEditing?: boolean;
  aspect?: [number, number];
}): Promise<MediaPickOutcome> {
  try {
    if (typeof ImagePicker.getMediaLibraryPermissionsAsync !== 'function') {
      return {
        status: 'error',
        message: 'Photo library access is unavailable on this device.',
      };
    }

    let permission = await ImagePicker.getMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      if (permission.status === 'undetermined') {
        const agreed = await confirmPermissionRationale(options.purpose);
        if (!agreed) {
          return {
            status: 'denied',
            canAskAgain: true,
            message: 'Photo library access was declined before prompting.',
          };
        }
      }

      if (!permission.canAskAgain && permission.status === 'denied') {
        showDeniedAlert(false, options.purpose);
        return {
          status: 'denied',
          canAskAgain: false,
          message: 'Photo library permission is disabled in device Settings.',
        };
      }

      permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showDeniedAlert(permission.canAskAgain, options.purpose);
        return {
          status: 'denied',
          canAskAgain: permission.canAskAgain,
          message: 'Photo library access was not granted.',
        };
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: options.allowsEditing ?? false,
      aspect: options.aspect,
      quality: 0.85,
    });

    if (result.canceled) {
      return { status: 'canceled' };
    }

    const asset = result.assets?.[0];
    if (!asset || !isSupportedImageAsset(asset)) {
      return {
        status: 'error',
        message:
          'The selected file is not a supported or readable image format.',
      };
    }

    return {
      status: 'selected',
      uri: asset.uri,
      persisted: false,
    };
  } catch (err) {
    return {
      status: 'error',
      message:
        err instanceof Error
          ? err.message
          : 'Unable to open the device photo library.',
    };
  }
}
