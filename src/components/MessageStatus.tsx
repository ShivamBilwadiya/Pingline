import { AlertCircle, Check, Clock } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { MessageStatus as MessageStatusType } from '@/types/messaging';

interface MessageStatusProps {
  status: MessageStatusType;
  color: string;
  dangerColor: string;
  showLabel?: boolean;
}

export function MessageStatus({
  status,
  color,
  dangerColor,
  showLabel = false,
}: MessageStatusProps) {
  if (status === 'sending') {
    return (
      <View style={styles.row}>
        <Clock size={12} color={color} strokeWidth={2.2} />
        {showLabel ? (
          <Text style={[styles.label, { color }]}>Sending</Text>
        ) : null}
      </View>
    );
  }

  if (status === 'failed') {
    return (
      <View style={styles.row}>
        <AlertCircle size={12} color={dangerColor} strokeWidth={2.2} />
        <Text style={[styles.label, { color: dangerColor }]}>Failed</Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Check size={13} color={color} strokeWidth={2.3} />
      {showLabel ? (
        <Text style={[styles.label, { color }]}>Sent</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
  },
});
