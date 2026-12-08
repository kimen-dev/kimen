import { fixedColumnCount } from '#kimen-shared/grid-columns';
import { Children, isValidElement, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { resolveKiGridProps } from './generated/ki-grid.js';
import type { KiGridProps } from './generated/ki-grid.js';
import { resolveLayoutGap } from './layout-gap.js';
import { useComponentTheme } from './theme-context.js';

export type { KiGridProps } from './generated/ki-grid.js';

// Keep authored CSS lengths in the same units as the token generator.
const dpPerRem = 16;
const portableLength = /^(\d+(?:\.\d+)?|\.\d+)(dp|px|rem)?$/u;

function minimumWidth(value: string, fallback: number): number {
  if (value === '15rem') return fallback;
  const match = portableLength.exec(value.trim());
  if (!match) return fallback;
  const amount = Number(match[1]) * (match[2] === 'rem' ? dpPerRem : 1);
  return Number.isFinite(amount) && amount > 0 ? amount : fallback;
}

export function KiGrid(props: KiGridProps): ReactElement {
  const { children, columns, gap, minColumn, testID } = resolveKiGridProps(props);
  const { tokens, direction } = useComponentTheme();
  const [width, setWidth] = useState(0);
  const spacing = resolveLayoutGap(tokens, gap, 'xl');
  const fixed = fixedColumnCount(columns);
  const minimum = minimumWidth(minColumn, tokens['ki-layout-grid-min']);
  const availableTracks = Math.max(1, Math.floor((width + spacing) / (minimum + spacing)));
  const tracks =
    fixed === undefined
      ? availableTracks
      : width >= tokens['ki-layout-grid-fixed-breakpoint']
        ? Math.min(fixed, Math.max(1, Math.floor((width + spacing) / Math.max(1, spacing))))
        : 1;
  const track = (width - spacing * (tracks - 1)) / tracks;

  return (
    <View
      testID={testID}
      onLayout={({ nativeEvent }) => {
        setWidth(nativeEvent.layout.width);
      }}
      style={{ direction, flexDirection: 'row', flexWrap: 'wrap', gap: spacing }}
    >
      {Children.map(children, (child) => {
        if (child == null) return null;
        const hint = isValidElement<{ 'data-span'?: number | string }>(child)
          ? child.props['data-span']
          : undefined;
        const span = (hint === 2 || hint === '2') && tracks > 1 ? 2 : 1;
        return (
          <View style={{ width: width > 0 ? track * span + spacing * (span - 1) : 'auto' }}>
            {child}
          </View>
        );
      })}
    </View>
  );
}
