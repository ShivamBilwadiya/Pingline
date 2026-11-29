import React from 'react';
import { type StyleProp, Text, type TextStyle } from 'react-native';

interface HighlightTextProps {
  text: string;
  query?: string;
  style?: StyleProp<TextStyle>;
  highlightStyle?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

export function HighlightText({
  text,
  query,
  style,
  highlightStyle,
  numberOfLines,
}: HighlightTextProps) {
  const trimmed = query?.trim() ?? '';
  if (!trimmed) {
    return (
      <Text style={style} numberOfLines={numberOfLines}>
        {text}
      </Text>
    );
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const parts: { segment: string; matched: boolean }[] = [];

  let cursor = 0;
  while (cursor < text.length) {
    const matchIndex = lowerText.indexOf(lowerQuery, cursor);
    if (matchIndex === -1) {
      parts.push({ segment: text.slice(cursor), matched: false });
      break;
    }
    if (matchIndex > cursor) {
      parts.push({ segment: text.slice(cursor, matchIndex), matched: false });
    }
    parts.push({
      segment: text.slice(matchIndex, matchIndex + trimmed.length),
      matched: true,
    });
    cursor = matchIndex + trimmed.length;
  }

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parts.map((part, index) =>
        part.matched ? (
          <Text key={index} style={highlightStyle}>
            {part.segment}
          </Text>
        ) : (
          part.segment
        )
      )}
    </Text>
  );
}
