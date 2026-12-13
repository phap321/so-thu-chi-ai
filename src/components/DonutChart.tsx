import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { COLORS } from '@/constants/theme';

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  percentage: number;
}

interface DonutChartProps {
  slices: DonutSlice[];
  size?: number;
  emptyText?: string;
}

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
): string {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, endAngle);
  const p3 = polarToCartesian(cx, cy, innerR, endAngle);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

export function DonutChart({
  slices,
  size = 210,
  emptyText = 'Chưa có dữ liệu',
}: DonutChartProps) {
  const total = slices.reduce((acc, s) => acc + s.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.45;
  const innerR = size * 0.21;
  const labelR = (outerR + innerR) / 2;

  if (total <= 0 || slices.length === 0) {
    return (
      <View style={[styles.emptyWrap, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={cx}
            cy={cy}
            r={(outerR + innerR) / 2}
            stroke={COLORS.border}
            strokeWidth={outerR - innerR}
            fill="none"
          />
        </Svg>
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    );
  }

  let currentAngle = 0;

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <G>
          {slices.length === 1 ? (
            <>
              <Circle
                cx={cx}
                cy={cy}
                r={(outerR + innerR) / 2}
                stroke={slices[0].color}
                strokeWidth={outerR - innerR}
                fill="none"
              />
              <SvgText
                x={cx}
                y={cy + innerR + (outerR - innerR) / 2 + 4}
                fill="#FFFFFF"
                fontSize={12}
                fontWeight="600"
                textAnchor="middle"
              >
                {slices[0].label.length > 13
                  ? `${slices[0].label.slice(0, 11)}...`
                  : slices[0].label}
              </SvgText>
            </>
          ) : (
            slices.map((slice) => {
              const sweep = (slice.value / total) * 360;
              const startAngle = currentAngle;
              const endAngle = currentAngle + Math.max(sweep, 0.5);
              currentAngle = endAngle;
              const midAngle = (startAngle + endAngle) / 2;
              const labelPos = polarToCartesian(cx, cy, labelR, midAngle);
              const shortLabel =
                slice.label.length > 10
                  ? `${slice.label.slice(0, 9)}..`
                  : slice.label;

              return (
                <G key={slice.id}>
                  <Path
                    d={createSlicePath(
                      cx,
                      cy,
                      outerR,
                      innerR,
                      startAngle,
                      endAngle
                    )}
                    fill={slice.color}
                  />
                  {slice.percentage >= 14 && (
                    <SvgText
                      x={labelPos.x}
                      y={labelPos.y + 4}
                      fill="#FFFFFF"
                      fontSize={11}
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {shortLabel}
                    </SvgText>
                  )}
                </G>
              );
            })
          )}
        </G>
      </Svg>
    </View>
  );
}
/**          */
const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginVertical: 8,
  },
  emptyText: {
    position: 'absolute',
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
});
