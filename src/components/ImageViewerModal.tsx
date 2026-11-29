import { X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MediaImage } from '@/components/MediaImage';
import { Spacing } from '@/constants/theme';

interface ImageViewerModalProps {
  uri: string | null;
  onClose: () => void;
}

export function ImageViewerModal({ uri, onClose }: ImageViewerModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={Boolean(uri)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityLabel="Close image preview"
          accessibilityRole="button"
          style={[
            styles.closeButton,
            { top: insets.top + Spacing.md },
          ]}
        >
          <X size={22} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>

        {uri ? (
          <MediaImage
            uri={uri}
            style={styles.fullImage}
            contentFit="contain"
          />
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: Spacing.lg,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: '100%',
    height: '82%',
    backgroundColor: '#000000',
  },
});
