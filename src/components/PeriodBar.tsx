import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS } from '@/constants/theme';

interface PeriodBarProps {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  onPressLabel?: () => void;
}

export function PeriodBar({
  label,
  onPrev,
  onNext,
  onPressLabel,
}: PeriodBarProps) {
  return (
    <View style={styles.row}>
      <TouchableOpacity
        onPress={onPrev}
        hitSlop={10}
        style={styles.arrowBtn}
        accessibilityLabel="Kỳ trước"
      >
        <Ionicons name="chevron-back" size={18} color={COLORS.textSecondary} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.pill}
        onPress={onPressLabel}
        activeOpacity={onPressLabel ? 0.7 : 1}
        disabled={!onPressLabel}
      >
        <Text style={styles.label}>{label}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onNext}
        hitSlop={10}
        style={styles.arrowBtn}
        accessibilityLabel="Kỳ sau"
      >
        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  arrowBtn: {
    padding: 6,
  },
  pill: {
    flex: 1,
    marginHorizontal: 8,
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});
