import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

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
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <TouchableOpacity onPress={onPrev}>
        <Text>{'<'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={onPressLabel} disabled={!onPressLabel}>
        <Text>{label}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={onNext}>
        <Text>{'>'}</Text>
      </TouchableOpacity>
    </View>
  );
}