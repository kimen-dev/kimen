import { View } from 'react-native';
import Svg, { Polygon, Polyline } from 'react-native-svg';

type Side = 'top' | 'bottom' | 'start' | 'end';

interface ArrowProps {
  direction: 'ltr' | 'rtl';
  placement: string;
  size: number;
  zero: number;
  color: string;
  center?: number;
  borderColor?: string;
  borderWidth?: number;
}

export function OverlayArrow({
  direction,
  placement,
  size,
  zero,
  color,
  center,
  borderColor,
  borderWidth = zero,
}: ArrowProps) {
  if (size <= zero) return null;
  const side = placement.split('-')[0] as Side;
  const width = size * 2;
  const vertical = side === 'top' || side === 'bottom';
  const physicalRight = (side === 'start') === (direction === 'ltr');
  // The vertices run from the panel edge to the tip and back. The open
  // polyline paints only the two exposed edges, leaving the seam filled.
  const points = vertical
    ? side === 'top'
      ? `0,0 ${String(size)},${String(size)} ${String(width)},0`
      : `0,${String(size)} ${String(size)},0 ${String(width)},${String(size)}`
    : physicalRight
      ? `0,0 ${String(size)},${String(size)} 0,${String(width)}`
      : `${String(size)},0 0,${String(size)} ${String(size)},${String(width)}`;
  const reach = size + borderWidth;
  const crossStart = center === undefined ? undefined : center - size - 2 * borderWidth;
  const horizontalExtent = (vertical ? width : size) + 2 * borderWidth;
  const verticalExtent = (vertical ? size : width) + 2 * borderWidth;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        alignSelf: vertical && center === undefined ? 'center' : undefined,
        top: side === 'bottom' ? -reach : vertical ? undefined : (crossStart ?? zero),
        bottom: side === 'top' ? -reach : !vertical && center === undefined ? zero : undefined,
        start: side === 'end' ? -reach : vertical ? crossStart : undefined,
        end: side === 'start' ? -reach : undefined,
        justifyContent: !vertical && center === undefined ? 'center' : undefined,
      }}
    >
      <Svg
        testID="kimen-overlay-arrow"
        width={horizontalExtent}
        height={verticalExtent}
        viewBox={`${String(-borderWidth)} ${String(-borderWidth)} ${String(horizontalExtent)} ${String(verticalExtent)}`}
      >
        <Polygon points={points} fill={color} />
        {borderColor && borderWidth > zero && (
          <Polyline
            points={points}
            fill="none"
            stroke={borderColor}
            strokeWidth={borderWidth}
            strokeLinejoin="round"
          />
        )}
      </Svg>
    </View>
  );
}
