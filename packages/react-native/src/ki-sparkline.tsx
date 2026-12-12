import { sparklineBars, sparklinePath, sparklineValues } from '#kimen-shared/sparkline-data';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { resolveKiSparklineProps } from './generated/ki-sparkline.js';
import type { KiSparklineProps } from './generated/ki-sparkline.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSparklineProps } from './generated/ki-sparkline.js';

const defaultHeight = resolveKiSparklineProps({ values: [] }).height;

/** Draws a compact, labeled trend and its most recent observation. */
export function KiSparkline(props: KiSparklineProps): ReactElement | null {
  const { values, label, heading, description, tone, type, area, width, height, testID } =
    resolveKiSparklineProps(props);
  const { tokens, direction } = useComponentTheme('ki-sparkline');
  const [available, setAvailable] = useState<number>();
  const samples = sparklineValues(values);
  const name = label?.trim() ? label : heading;
  if (!name || samples.length < 2) return null;

  const explicitWidth =
    width !== undefined && Number.isFinite(width) && width > 0 ? width : undefined;
  const inlineSize = available ?? explicitWidth ?? tokens['ki-layout-spacing-22xl'];
  const blockSize = Number.isFinite(height) && height > 0 ? height : defaultHeight;
  const rtl = direction === 'rtl';
  const bar = type === 'bar';
  const trend = sparklinePath(samples, inlineSize, blockSize, rtl);
  const gap = tokens['ki-sparkline-bar-gap'];
  const slot = Math.max(0, (inlineSize - gap * (samples.length - 1)) / samples.length);
  const ink = tokens[tone === 'neutral' ? 'ki-sparkline-neutral-ink' : 'ki-sparkline-primary-ink'];
  const stroke = tokens['ki-sparkline-line-width'];

  return (
    <View
      testID={testID}
      accessible={Platform.OS === 'ios'}
      importantForAccessibility="yes"
      accessibilityRole="image"
      accessibilityLabel={[name, description].filter(Boolean).join(', ')}
      onLayout={(event) => {
        const { width: measured } = event.nativeEvent.layout;
        setAvailable(measured > 0 ? measured : undefined);
      }}
      style={{
        direction,
        width: explicitWidth,
        alignSelf: explicitWidth ? 'flex-start' : 'stretch',
      }}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg
          height={blockSize}
          viewBox={`0 0 ${String(inlineSize)} ${String(blockSize)}`}
          preserveAspectRatio="none"
        >
          {bar &&
            sparklineBars(samples).map(({ start, size }, index) => {
              const length = size * blockSize;
              if (length <= 0) return null;
              const corner = Math.min(tokens['ki-sparkline-bar-radius'], slot / 2, length / 2);
              const offset = index * (slot + gap);
              return (
                <Rect
                  key={index}
                  transform={[
                    { translateX: rtl ? inlineSize - offset - slot : offset },
                    { translateY: start * blockSize },
                  ]}
                  width={slot}
                  height={length}
                  rx={corner}
                  ry={corner}
                  fill={ink}
                />
              );
            })}
          {!bar && area && (
            <Path d={trend.area} fill={ink} opacity={tokens['ki-sparkline-area-opacity']} />
          )}
          {!bar && (
            <Path
              d={trend.line}
              fill="none"
              stroke={ink}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {!bar && <Circle cx={trend.end[0]} cy={trend.end[1]} r={stroke} fill={ink} />}
        </Svg>
      </View>
    </View>
  );
}
