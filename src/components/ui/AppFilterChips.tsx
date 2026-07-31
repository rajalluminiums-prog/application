import React from 'react';
import { View, ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { theme } from '../../theme';

interface AppFilterChipsProps {
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
  horizontal?: boolean;
}

const AppFilterChips: React.FC<AppFilterChipsProps> = ({ options, selected, onSelect, horizontal = true }) => {
  const handleSelect = (option: string) => {
    Haptics.selectionAsync();
    onSelect(option);
  };

  const renderChips = () => (
    options.map((option) => {
      const isActive = option === selected;
      return (
        <TouchableOpacity
          key={option}
          style={[styles.chip, isActive ? styles.activeChip : styles.inactiveChip]}
          onPress={() => handleSelect(option)}
        >
          <Text style={[styles.text, isActive ? styles.activeText : styles.inactiveText]}>
            {option}
          </Text>
        </TouchableOpacity>
      );
    })
  );

  if (horizontal) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderChips()}
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      {renderChips()}
    </View>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: theme.spacing.md,
  },
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: theme.spacing.md,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  activeChip: {
    backgroundColor: theme.colors.primary,
  },
  inactiveChip: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
  },
  activeText: {
    color: theme.colors.surface,
  },
  inactiveText: {
    color: theme.colors.textMuted,
  },
});

export default AppFilterChips;
