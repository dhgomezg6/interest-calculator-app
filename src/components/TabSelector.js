import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING } from '../styles/theme';

export default function TabSelector({
  options = [], // [{ label: 'Básico', value: 'basic' }]
  selectedValue,
  onSelect,
  activeColor = COLORS.investment,
  style,
}) {
  return (
    <View style={[styles.container, style]}>
      {options.map((option) => {
        const isActive = option.value === selectedValue;
        return (
          <TouchableOpacity
            key={option.value}
            onPress={() => onSelect(option.value)}
            style={[
              styles.tab,
              isActive && {
                backgroundColor: COLORS.surfaceLight,
                borderColor: activeColor,
              },
            ]}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabLabel,
                isActive ? { color: COLORS.text, fontWeight: '700' } : { color: COLORS.textSecondary },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#111115',
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
});
