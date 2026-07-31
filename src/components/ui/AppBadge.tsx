import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { theme } from '../../theme';

interface AppBadgeProps {
  label: string;
  color?: string;
  variant?: 'status' | 'count' | 'category';
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

export default function AppBadge({
  label,
  color = theme.colors.primary,
  variant = 'status',
  size = 'sm',
  style,
}: AppBadgeProps) {
  const getContainerStyle = (): ViewStyle => {
    const base: ViewStyle = {};
    if (variant === 'status') {
      base.backgroundColor = `${color}20`;
      base.borderRadius = 6;
      if (size === 'sm') {
        base.paddingHorizontal = 8;
        base.paddingVertical = 4;
      } else {
        base.paddingHorizontal = 12;
        base.paddingVertical = 6;
      }
    } else if (variant === 'count') {
      base.backgroundColor = `${theme.colors.primary}15`;
      base.borderRadius = theme.borderRadius.full;
      base.paddingHorizontal = 6;
      base.paddingVertical = 2;
      base.minWidth = 24;
      base.alignItems = 'center';
      base.justifyContent = 'center';
    } else if (variant === 'category') {
      base.backgroundColor = `${theme.colors.primary}15`;
      base.borderRadius = theme.borderRadius.full;
      base.paddingHorizontal = 12;
      base.paddingVertical = 6;
    }
    return base;
  };

  const getTextStyle = () => {
    let textColor = color;
    if (variant === 'count' || variant === 'category') {
      textColor = theme.colors.primary;
    }
    return {
      color: textColor,
      fontSize: size === 'sm' ? 11 : 12,
    };
  };

  return (
    <View style={[styles.container, getContainerStyle(), style]}>
      <Text style={[styles.text, getTextStyle()]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
