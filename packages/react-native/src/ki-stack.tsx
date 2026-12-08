import type { ReactElement } from 'react';
import { View } from 'react-native';

import { resolveKiStackProps } from './generated/ki-stack.js';
import type { KiStackProps } from './generated/ki-stack.js';
import { resolveLayoutGap } from './layout-gap.js';
import { useComponentTheme } from './theme-context.js';

export type { KiStackProps } from './generated/ki-stack.js';

const edges = { start: 'flex-start', end: 'flex-end' } as const;

export function KiStack(props: KiStackProps): ReactElement {
  const { align, children, direction, gap, justify, wrap, testID } = resolveKiStackProps(props);
  const theme = useComponentTheme();
  return (
    <View
      testID={testID}
      style={{
        direction: theme.direction,
        flexDirection: direction,
        flexWrap: wrap ? 'wrap' : 'nowrap',
        gap: resolveLayoutGap(theme.tokens, gap, 'md'),
        alignItems: align === 'start' || align === 'end' ? edges[align] : align,
        justifyContent:
          justify === 'between' ? 'space-between' : justify === 'center' ? justify : edges[justify],
      }}
    >
      {children}
    </View>
  );
}
