// ─────────────────────────────────────────────────────────────────────────────
// Card — Glassmorphism dark card with configurable variants
// ─────────────────────────────────────────────────────────────────────────────

import { View, StyleSheet, type ViewStyle } from 'react-native';
import { colors, borderRadius, spacing, shadow } from '../../constants/theme';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  style?: ViewStyle;
  padded?: boolean;
}

export default function Card({
  children,
  variant = 'default',
  style,
  padded = true,
}: CardProps) {
  return (
    <View style={[
      styles.base,
      padded && styles.padded,
      variant === 'elevated' && styles.elevated,
      variant === 'outlined' && styles.outlined,
      style,
    ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border.default,
    ...shadow.none,
  },
  padded: {
    padding: spacing.lg,
  },
  elevated: {
    backgroundColor: colors.bg.tertiary,
    ...shadow.ambient,
  },
  outlined: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
  },
});
