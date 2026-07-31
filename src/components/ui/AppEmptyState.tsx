import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../../theme';

type IoniconsName = keyof typeof Ionicons.glyphMap;

interface AppEmptyStateProps {
  icon: string;
  message: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

const AppEmptyState: React.FC<AppEmptyStateProps> = ({ icon, message, action }) => {
  const handleAction = () => {
    if (action) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      action.onPress();
    }
  };

  return (
    <View style={styles.container}>
      <Ionicons name={icon as IoniconsName} size={56} color={`${theme.colors.textMuted}80`} />
      <Text style={styles.message}>{message}</Text>
      {action && (
        <TouchableOpacity style={styles.button} onPress={handleAction}>
          <Text style={styles.buttonText}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  message: {
    fontSize: 15,
    color: theme.colors.textMuted,
    marginTop: 16,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  button: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: theme.colors.primary,
  },
  buttonText: {
    color: theme.colors.surface,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AppEmptyState;
