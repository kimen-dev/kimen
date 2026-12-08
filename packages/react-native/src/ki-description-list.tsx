import { Children, isValidElement, useState } from 'react';
import type { ReactElement } from 'react';
import { View, useWindowDimensions } from 'react-native';

import { DescriptionFlowContext } from './description-flow.js';
import { resolveKiDescriptionListProps } from './generated/ki-description-list.js';
import type { KiDescriptionListProps } from './generated/ki-description-list.js';
import { KiDescription } from './ki-description.js';
import { useComponentTheme } from './theme-context.js';

export type { KiDescriptionListProps } from './generated/ki-description-list.js';

/** Lays out the named fields of a single record in native reading order. */
export function KiDescriptionList(props: KiDescriptionListProps): ReactElement {
  const { children, density, label, layout, testID } = resolveKiDescriptionListProps(props);
  const { tokens, direction, fontScale } = useComponentTheme('ki-description-list');
  const window = useWindowDimensions();
  const [measuredWidth, setWidth] = useState<number>();
  const width = measuredWidth ?? window.width;
  const columns = layout === 'columns';
  const compact = density === 'compact';
  const minimum = tokens['ki-description-list-column-width'] * Math.max(1, fontScale);
  const stacked = columns || width < minimum;
  const gap = tokens['ki-description-list-row-gap'];
  const count = Math.max(1, Math.floor((width + gap) / (minimum + gap)));
  const basis = columns ? (width - gap * (count - 1)) / count : undefined;
  const rows = Children.toArray(children).filter(
    (child): child is ReactElement => isValidElement(child) && child.type === KiDescription,
  );

  return (
    <View
      testID={testID}
      accessible={false}
      accessibilityRole="list"
      accessibilityLabel={label.trim() ? label.trim() : undefined}
      focusable={false}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
      }}
      style={{
        direction,
        flexDirection: columns ? 'row' : 'column',
        flexWrap: columns ? 'wrap' : undefined,
        columnGap: columns ? gap : undefined,
        rowGap: columns
          ? tokens[compact ? 'ki-description-list-row-compact-padding' : 'ki-layout-spacing-3xl']
          : undefined,
      }}
    >
      {rows.map((row, index) => (
        <DescriptionFlowContext.Provider
          key={row.key}
          value={{ columns, compact, stacked, separator: !columns && index > 0, basis }}
        >
          {row}
        </DescriptionFlowContext.Provider>
      ))}
    </View>
  );
}
