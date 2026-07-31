import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme';

interface AppButtonProps {
  variant?: 'primary' | 'outline' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function AppButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  onPress,
  children,
  style,
}: AppButtonProps) {
  const handlePress = () => {
    if (!disabled && !loading) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPress();
    }
  };

  const getContainerStyle = (): ViewStyle => {
    const base: ViewStyle = {};
    switch (variant) {
      case 'primary':
        base.backgroundColor = theme.colors.primary;
        break;
      case 'outline':
        base.backgroundColor = 'transparent';
        base.borderWidth = 1;
        base.borderColor = theme.colors.primary;
        break;
      case 'danger':
        base.backgroundColor = theme.colors.error;
        break;
      case 'success':
        base.backgroundColor = theme.colors.success;
        break;
      case 'ghost':
        base.backgroundColor = 'transparent';
        break;
    }

    switch (size) {
      case 'sm':
        base.paddingVertical = 8;
        base.paddingHorizontal = 16;
        break;
      case 'md':
        base.paddingVertical = 14;
        base.paddingHorizontal = 24;
        break;
      case 'lg':
        base.paddingVertical = 18;
        base.paddingHorizontal = 32;
        break;
    }
    return base;
  };

  const getTextStyle = (): TextStyle => {
    const base: TextStyle = {
      textAlign: 'center',
    };
    switch (variant) {
      case 'primary':
      case 'danger':
      case 'success':
        base.color = theme.colors.surface;
        break;
      case 'outline':
      case 'ghost':
        base.color = theme.colors.primary;
        break;
    }

    switch (size) {
      case 'sm':
        base.fontSize = 14;
        base.fontWeight = '500';
        break;
      case 'md':
        base.fontSize = 16;
        base.fontWeight = '500';
        break;
      case 'lg':
        base.fontSize = 18;
        base.fontWeight = '700';
        break;
    }
    return base;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        styles.button,
        getContainerStyle(),
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={getTextStyle().color}
          style={styles.icon}
        />
      ) : icon ? (
        <Ionicons
          name={icon}
          size={getTextStyle().fontSize ? (getTextStyle().fontSize as number) + 4 : 20}
          color={getTextStyle().color as string}
          style={styles.icon}
        />
      ) : null}
      <Text style={[styles.text, getTextStyle()]}>{children}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: theme.borderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  icon: {
    marginRight: theme.spacing.sm,
  },
});
