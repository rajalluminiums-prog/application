// ─────────────────────────────────────────────────────────────────────────────
// Badge — Category / Status indicator with adaptive colors
// ─────────────────────────────────────────────────────────────────────────────

import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { colors, borderRadius, spacing, fontSize, fontWeight } from '../../constants/theme';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

const BADGE_COLORS: Record<BadgeVariant, { bg: string; text: string }> = {
  default:  { bg: 'rgba(100,116,139,0.2)', text: '#94A3B8' },
  success:  { bg: 'rgba(34,197,94,0.15)',  text: '#4ADE80' },
  warning:  { bg: 'rgba(245,158,11,0.15)', text: '#FBBF24' },
  danger:   { bg: 'rgba(239,68,68,0.15)',  text: '#F87171' },
  info:     { bg: 'rgba(6,182,212,0.15)',   text: '#22D3EE' },
  purple:   { bg: 'rgba(139,92,246,0.15)', text: '#A78BFA' },
};

export default function Badge({ label, variant = 'default', size = 'sm', style }: BadgeProps) {
  const c = BADGE_COLORS[variant];
  return (
    <View style={[
      styles.base,
      size === 'md' && styles.md,
      { backgroundColor: c.bg },
      style,
    ]}>
      <Text style={[
        styles.text,
        size === 'md' && styles.textMd,
        { color: c.text },
      ]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  md: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  text: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textMd: {
    fontSize: fontSize.sm,
  },
});
