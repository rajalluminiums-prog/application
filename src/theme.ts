import { Platform } from 'react-native';

export const theme = {
  colors: {
    primary: '#00288E',
    primaryLight: '#3353A5',
    primaryDark: '#001A5E',
    background: '#FAF9F6',
    surface: '#FFFFFF',
    surfaceVariant: '#F3F4F6',
    text: '#1A1C1A',
    textMuted: '#444653',
    border: '#E2E8F0',
    error: '#EF4444',
    success: '#10B981',
    successBg: '#ECFDF5',
    successText: '#065F46',
  },
  typography: {
    display: {
      fontSize: 32,
      fontWeight: '800' as const,
      letterSpacing: -0.5,
    },
    headline: {
      fontSize: 24,
      fontWeight: '700' as const,
      letterSpacing: -0.3,
    },
    title: {
      fontSize: 18,
      fontWeight: '600' as const,
      letterSpacing: -0.2,
    },
    bodyLarge: {
      fontSize: 16,
      fontWeight: '500' as const,
      letterSpacing: 0,
    },
    body: {
      fontSize: 14,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },
    label: {
      fontSize: 12,
      fontWeight: '600' as const,
      textTransform: 'uppercase' as const,
      letterSpacing: 0.5,
    }
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
  elevation: {
    level1: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    level2: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 4,
    },
    level3: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
      elevation: 8,
    },
  }
};
