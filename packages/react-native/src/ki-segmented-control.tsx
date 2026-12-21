import { resolveSegmentSelection } from '#kimen-shared/ki-segmented-control-selection';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { FieldGroupLabel } from './field-ui.js';
import { resolveKiSegmentProps } from './generated/ki-segment.js';
import type { KiSegmentProps } from './generated/ki-segment.js';
import { resolveKiSegmentedControlProps } from './generated/ki-segmented-control.js';
import type { KiSegmentedControlProps } from './generated/ki-segmented-control.js';
import { KiSegment } from './ki-segment.js';
import { SegmentItemContext } from './segment-context.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSegmentedControlProps } from './generated/ki-segmented-control.js';

export function KiSegmentedControl(props: KiSegmentedControlProps): ReactElement {
  const options = resolveKiSegmentedControlProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-segmented-control');
  const [current, setCurrent] = useState(options.value);
  const pendingNotification = useRef<string>(null);
  const roster = Children.toArray(options.children).flatMap((child) =>
    isValidElement<KiSegmentProps>(child) && child.type === KiSegment
      ? [{ child, option: resolveKiSegmentProps(child.props) }]
      : [],
  );
  const { selectedIndex, available } = resolveSegmentSelection(
    roster.map(({ option }) => option),
    options.provided.value ? options.value : current,
  );

  useLayoutEffect(() => {
    const value = pendingNotification.current;
    pendingNotification.current = null;
    if (value !== null) options.onKiChange?.({ value });
  });

  return (
    <View
      testID={options.testID}
      style={{ direction, alignSelf: options.fullWidth ? 'stretch' : 'flex-start' }}
    >
      <FieldGroupLabel
        role="radiogroup"
        label={options.label}
        hidden
        disabled={false}
        style={typography['body-1']}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: options.fullWidth ? 'wrap' : undefined,
          backgroundColor: tokens['ki-segmented-track-bg'],
          borderRadius: tokens['ki-segmented-radius'],
          gap: tokens['ki-segmented-track-gap'],
          padding: tokens['ki-segmented-track-padding'],
        }}
      >
        {roster.map(({ child, option }, index) => (
          <SegmentItemContext.Provider
            key={child.key}
            value={{
              fullWidth: options.fullWidth,
              size: options.size,
              selected: index === selectedIndex,
              disabled: !available[index],
              activate() {
                if (index === selectedIndex || !available[index]) return;
                if (options.provided.value) {
                  options.onKiChange?.({ value: option.value });
                } else {
                  pendingNotification.current = option.value;
                  setCurrent(option.value);
                }
              },
            }}
          >
            {child}
          </SegmentItemContext.Provider>
        ))}
      </View>
    </View>
  );
}
