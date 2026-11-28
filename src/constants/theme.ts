import { Platform } from 'react-native';

export interface ThemePalette {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSecondary: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  borderSubtle: string;
  accent: string;
  accentMuted: string;
  accentText: string;
  bubbleOutgoing: string;
  bubbleOutgoingText: string;
  bubbleOutgoingMeta: string;
  bubbleIncoming: string;
  bubbleIncomingText: string;
  bubbleIncomingMeta: string;
  online: string;
  danger: string;
  dangerMuted: string;
  warning: string;
  overlay: string;
  tabBar: string;
  tabInactive: string;
}

export const LightPalette: ThemePalette = {
  mode: 'light',
  background: '#FFFFFF',
  surface: '#F7F8FA',
  surfaceElevated: '#FFFFFF',
  surfaceSecondary: '#EFF1F5',
  text: '#0F172A',
  textSecondary: '#64748B',
  textTertiary: '#94A3B8',
  border: '#E5E7EB',
  borderSubtle: '#F1F5F9',
  accent: '#2563EB',
  accentMuted: '#EFF4FF',
  accentText: '#FFFFFF',
  bubbleOutgoing: '#2563EB',
  bubbleOutgoingText: '#FFFFFF',
  bubbleOutgoingMeta: 'rgba(255, 255, 255, 0.78)',
  bubbleIncoming: '#F1F3F6',
  bubbleIncomingText: '#0F172A',
  bubbleIncomingMeta: '#64748B',
  online: '#16A34A',
  danger: '#DC2626',
  dangerMuted: '#FEF2F2',
  warning: '#D97706',
  overlay: 'rgba(15, 23, 42, 0.45)',
  tabBar: '#FFFFFF',
  tabInactive: '#64748B',
};

export const DarkPalette: ThemePalette = {
  mode: 'dark',
  background: '#0E1116',
  surface: '#151921',
  surfaceElevated: '#1C212B',
  surfaceSecondary: '#1E2430',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textTertiary: '#6B7280',
  border: '#232934',
  borderSubtle: '#1A1F28',
  accent: '#3B82F6',
  accentMuted: '#172542',
  accentText: '#FFFFFF',
  bubbleOutgoing: '#2563EB',
  bubbleOutgoingText: '#FFFFFF',
  bubbleOutgoingMeta: 'rgba(255, 255, 255, 0.78)',
  bubbleIncoming: '#1E2430',
  bubbleIncomingText: '#F3F4F6',
  bubbleIncomingMeta: '#9CA3AF',
  online: '#22C55E',
  danger: '#EF4444',
  dangerMuted: '#2B1618',
  warning: '#F59E0B',
  overlay: 'rgba(0, 0, 0, 0.65)',
  tabBar: '#151921',
  tabInactive: '#8B949E',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const Typography = {
  headerTitle: {
    fontSize: 21,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.5,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400' as const,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '400' as const,
  },
  meta: {
    fontSize: 12,
    fontWeight: '400' as const,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700' as const,
  },
  mono: Platform.select({
    ios: 'ui-monospace',
    android: 'monospace',
    default: 'monospace',
  }),
};

// Restrained, editorial tones for monogram avatars when no photo is selected
export const AvatarTones = {
  slate: '#475569',
  indigo: '#3B5998',
  teal: '#2D6A6A',
  stone: '#57534E',
  steel: '#334E68',
  plum: '#5B4B6B',
  sage: '#3F6251',
  charcoal: '#374151',
} as const;
