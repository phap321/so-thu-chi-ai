import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { COLORS } from '@/constants/theme';

export function ScanHeaderButton() {
  return (
    <TouchableOpacity
      style={styles.circleBtn}
      onPress={() => router.push('/scanner')}
      activeOpacity={0.75}
      accessibilityLabel="Quét hóa đơn bằng camera"
    >
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M4 16v2a2 2 0 0 0 2 2h2"
          stroke={COLORS.textPrimary}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
        <Rect
          x="7"
          y="9"
          width="11"
          height="8"
          rx="1.8"
          stroke={COLORS.textPrimary}
          strokeWidth={1.7}
        />
        <Path
          d="M10 9l1-2h3l1 2"
          stroke={COLORS.textPrimary}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <Circle
          cx="12.5"
          cy="13"
          r="2"
          stroke={COLORS.textPrimary}
          strokeWidth={1.5}
        />
      </Svg>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
});


