import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { CategoryIconKey } from '@/types/finance';

interface Props {
  icon: CategoryIconKey | string;
  color: string;
  size?: number;
}

export function CategoryIcon({ icon, color, size = 26 }: Props) {
  const strokeProps = {
    stroke: color,
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  switch (icon) {
    case 'food':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 3v6a2 2 0 0 0 2 2h0v10" {...strokeProps} />
          <Path d="M6 3v5M8 3v6a2 2 0 0 1-2 2" {...strokeProps} />
          <Circle cx="12.5" cy="12" r="4.5" {...strokeProps} />
          <Circle cx="12.5" cy="12" r="2.2" {...strokeProps} />
          <Path d="M19.5 3v18M19.5 3c1.5 1.5 1.5 5 0 7" {...strokeProps} />
        </Svg>
      );
    case 'daily':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M10 3h4v2.5l2.5 3v11a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5v-11L10 5.5V3z" {...strokeProps} />
          <Rect x="9.5" y="11" width="5" height="6" rx="1" {...strokeProps} />
          <Line x1="9" y1="3" x2="15" y2="3" {...strokeProps} />
        </Svg>
      );
    case 'clothes':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z" {...strokeProps} />
        </Svg>
      );
    case 'cosmetics':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M10 9V4l4 2v3" {...strokeProps} />
          <Rect x="9" y="9" width="6" height="4" {...strokeProps} />
          <Rect x="8.5" y="13" width="7" height="8" rx="1" {...strokeProps} />
        </Svg>
      );
    case 'social':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M5 4l3 7a3 3 0 0 0 5-2L10 3z" {...strokeProps} />
          <Line x1="8" y1="12" x2="6" y2="20" {...strokeProps} />
          <Line x1="4" y1="20" x2="8" y2="20" {...strokeProps} />
          <Path d="M19 4l-3 7a3 3 0 0 1-5-2l3-6z" {...strokeProps} />
          <Line x1="16" y1="12" x2="18" y2="20" {...strokeProps} />
          <Line x1="16" y1="20" x2="20" y2="20" {...strokeProps} />
        </Svg>
      );
    case 'medical':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M10.5 4.5a3.5 3.5 0 0 1 5 5l-6 6a3.5 3.5 0 0 1-5-5l6-6z" {...strokeProps} />
          <Line x1="7.5" y1="7.5" x2="12.5" y2="12.5" {...strokeProps} />
          <Circle cx="17" cy="16.5" r="3.5" {...strokeProps} />
          <Line x1="15" y1="16.5" x2="19" y2="16.5" {...strokeProps} />
        </Svg>
      );
    case 'education':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="5" y="3" width="12" height="18" rx="1.5" {...strokeProps} />
          <Line x1="8" y1="3" x2="8" y2="21" {...strokeProps} />
          <Path d="M13 15l6-6 2 2-6 6-2.5.5z" {...strokeProps} />
        </Svg>
      );
    case 'electricity':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M4 10h9a3 3 0 0 1 3 3v1h-3v-1H4v-3z" {...strokeProps} />
          <Line x1="9" y1="6" x2="9" y2="10" {...strokeProps} />
          <Line x1="6" y1="6" x2="12" y2="6" {...strokeProps} />
          <Path d="M14.5 16.5c1 1.5 1.5 2.5 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.7.5-1.7 1.5-3.2z" {...strokeProps} />
        </Svg>
      );
    case 'transport':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="6" y="4" width="12" height="13" rx="3" {...strokeProps} />
          <Line x1="6" y1="11" x2="18" y2="11" {...strokeProps} />
          <Circle cx="9" cy="14" r="1" fill={color} />
          <Circle cx="15" cy="14" r="1" fill={color} />
          <Line x1="8" y1="17" x2="6" y2="20" {...strokeProps} />
          <Line x1="16" y1="17" x2="18" y2="20" {...strokeProps} />
        </Svg>
      );
    case 'telecom':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="7" y="2.5" width="10" height="19" rx="2" {...strokeProps} />
          <Line x1="10" y1="5" x2="14" y2="5" {...strokeProps} />
          <Circle cx="12" cy="18.5" r="0.8" fill={color} />
        </Svg>
      );
    case 'housing':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M3 10.5L12 3l9 7.5" {...strokeProps} />
          <Path d="M5 9.5V20h14V9.5" {...strokeProps} />
          <Rect x="9.5" y="13.5" width="5" height="6.5" {...strokeProps} />
        </Svg>
      );
    case 'salary':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="3" y="6" width="18" height="13" rx="2" {...strokeProps} />
          <Path d="M5 6l10-3 2 3" {...strokeProps} />
          <Rect x="15" y="10.5" width="6" height="4" rx="1" {...strokeProps} />
          <Circle cx="17.5" cy="12.5" r="0.7" fill={color} />
        </Svg>
      );
    case 'allowance':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M19 11c0-3.5-3.2-6-7-6s-7 2.5-7 6c0 2.5 1.3 4.3 3 5.2V19h2v-1.5h4V19h2v-2.8c1.7-.9 3-2.7 3-5.2z" {...strokeProps} />
          <Path d="M19 10h2v3h-2" {...strokeProps} />
          <Circle cx="15" cy="9.5" r="0.8" fill={color} />
        </Svg>
      );
    case 'bonus':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="4" y="8" width="16" height="4" rx="1" {...strokeProps} />
          <Rect x="5.5" y="12" width="13" height="8.5" rx="1" {...strokeProps} />
          <Line x1="12" y1="8" x2="12" y2="20.5" {...strokeProps} />
          <Path d="M12 8c-2-3-5-2.5-4.5-.5S12 8 12 8zm0 0c2-3 5-2.5 4.5-.5S12 8 12 8z" {...strokeProps} />
        </Svg>
      );
    case 'side_income':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M9 4h6l-1.5 3h-3L9 4z" {...strokeProps} />
          <Path d="M10.5 7c-3 1.5-5 4.5-5 8a5 5 0 0 0 5 5h3a5 5 0 0 0 5-5c0-3.5-2-6.5-5-8" {...strokeProps} />
          <Path d="M10.5 12l1.5 2 1.5-2M12 14v3.5" {...strokeProps} />
        </Svg>
      );
    case 'investment':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="9" cy="14" r="4.5" {...strokeProps} />
          <Path d="M13 6.5c0-1.1 2-2 4.5-2s4.5.9 4.5 2-2 2-4.5 2-4.5-.9-4.5-2z" {...strokeProps} />
          <Path d="M13 10.5c0 1.1 2 2 4.5 2s4.5-.9 4.5-2M13 14.5c0 1.1 2 2 4.5 2s4.5-.9 4.5-2" {...strokeProps} />
          <Line x1="13" y1="6.5" x2="13" y2="14.5" {...strokeProps} />
          <Line x1="22" y1="6.5" x2="22" y2="14.5" {...strokeProps} />
        </Svg>
      );
    case 'temp_income':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="13" cy="6" r="2.2" {...strokeProps} />
          <Circle cx="17.5" cy="9.5" r="2" {...strokeProps} />
          <Path d="M3 16h10l4-2.5c1-.5 2 .5 1 1.5L13.5 19H5l-2-1.5z" {...strokeProps} />
        </Svg>
      );
    case 'shopping':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M6 8h12l-1 12H7L6 8z" {...strokeProps} />
          <Path d="M9 8V6a3 3 0 0 1 6 0v2" {...strokeProps} />
        </Svg>
      );
    case 'coffee':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9z" {...strokeProps} />
          <Path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2" {...strokeProps} />
          <Line x1="8" y1="4" x2="8" y2="6.5" {...strokeProps} />
          <Line x1="12" y1="3.5" x2="12" y2="6.5" {...strokeProps} />
        </Svg>
      );
    case 'entertainment':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="3" y="6" width="18" height="12" rx="2" {...strokeProps} />
          <Path d="M10 9.5l5 2.5-5 2.5V9.5z" {...strokeProps} />
        </Svg>
      );
    case 'pet':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="7" cy="9" r="1.7" {...strokeProps} />
          <Circle cx="11" cy="6.5" r="1.7" {...strokeProps} />
          <Circle cx="15" cy="6.5" r="1.7" {...strokeProps} />
          <Circle cx="18" cy="10" r="1.7" {...strokeProps} />
          <Path d="M8 17c0-2.5 2-4.5 4.5-4.5S17 14.5 17 17c0 1.5-1.5 2.5-4.5 2.5S8 18.5 8 17z" {...strokeProps} />
        </Svg>
      );
    case 'gift':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x="4" y="8" width="16" height="4" rx="1" {...strokeProps} />
          <Rect x="5.5" y="12" width="13" height="8.5" rx="1" {...strokeProps} />
          <Line x1="12" y1="8" x2="12" y2="20.5" {...strokeProps} />
        </Svg>
      );
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="8" {...strokeProps} />
          <Circle cx="12" cy="12" r="2" fill={color} />
        </Svg>
      );
  }
}


