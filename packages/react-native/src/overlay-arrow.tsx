import { View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

type Side = 'top' | 'bottom' | 'start' | 'end';

interface ArrowProps {
  direction: 'ltr' | 'rtl';
  placement: string;
  size: number;
  zero: number;
  color: string;
}

export function OverlayArrow({ direction, placement, size, zero, color }: ArrowProps) {
  const side = placement.split('-')[0] as Side;
  const width = size * 2;
  const vertical = side === 'top' || side === 'bottom';
  const physicalRight = (side === 'start') === (direction === 'ltr');
  const points = vertical
    ? side === 'top'
      ? `0,0 ${String(width)},0 ${String(size)},${String(size)}`
      : `0,${String(size)} ${String(width)},${String(size)} ${String(size)},0`
    : physicalRight
      ? `0,0 0,${String(width)} ${String(size)},${String(size)}`
      : `${String(size)},0 ${String(size)},${String(width)} 0,${String(size)}`;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        alignSelf: vertical ? 'center' : undefined,
        top: side === 'bottom' ? -size : undefined,
        bottom: side === 'top' ? -size : undefined,
        start: side === 'end' ? -size : undefined,
        end: side === 'start' ? -size : undefined,
        ...(vertical ? {} : { top: zero, bottom: zero, justifyContent: 'center' }),
      }}
    >
      <Svg width={vertical ? width : size} height={vertical ? size : width}>
        <Polygon points={points} fill={color} />
      </Svg>
    </View>
  );
}
