// ─────────────────────────────────────────────────────────────────────────────
// Input — Text input with label, error state, and optional suffix
// ─────────────────────────────────────────────────────────────────────────────

import { View, Text, TextInput, StyleSheet, type TextInputProps, type ViewStyle } from 'react-native';
import { colors, borderRadius, spacing, fontSize, fontWeight } from '../../constants/theme';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  suffix?: string;
  containerStyle?: ViewStyle;
}

export default function Input({
  label,
  error,
  suffix,
  containerStyle,
  ...inputProps
}: InputProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, error ? styles.inputError : null]}>
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.text.disabled}
          {...inputProps}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    color: colors.text.secondary,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.default,
    paddingHorizontal: spacing.md,
  },
  inputError: {
    borderColor: colors.accent.danger,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: fontSize.md,
    color: colors.text.primary,
  },
  suffix: {
    fontSize: fontSize.sm,
    color: colors.text.muted,
    marginLeft: spacing.sm,
  },
  errorText: {
    fontSize: fontSize.xs,
    color: colors.accent.danger,
    marginLeft: 2,
  },
});
