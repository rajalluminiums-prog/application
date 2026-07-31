import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../../theme';

interface SegmentOption {
  label: string;
  value: string;
}

interface AppSegmentedControlProps {
  options: SegmentOption[];
  selected: string;
  onSelect: (value: string) => void;
}

const AppSegmentedControl: React.FC<AppSegmentedControlProps> = ({ options, selected, onSelect }) => {
  const handleSelect = (value: string) => {
    Haptics.selectionAsync();
    onSelect(value);
  };

  return (
    <View style={styles.container}>
      {options.map((option) => {
        const isActive = option.value === selected;
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.segment, isActive ? styles.activeSegment : styles.inactiveSegment]}
            onPress={() => handleSelect(option.value)}
          >
            <Text style={[styles.text, isActive ? styles.activeText : styles.inactiveText]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  activeSegment: {
    backgroundColor: theme.colors.primary,
  },
  inactiveSegment: {
    backgroundColor: theme.colors.surface,
  },
  text: {
    fontSize: 13,
  },
  activeText: {
    color: theme.colors.surface,
    fontWeight: '700',
  },
  inactiveText: {
    color: theme.colors.textMuted,
    fontWeight: '500',
  },
});

export default AppSegmentedControl;
