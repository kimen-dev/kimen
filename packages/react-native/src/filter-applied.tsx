import type { ReactElement } from 'react';
import { ScrollView, View } from 'react-native';

import { FieldGroupLabel } from './field-ui.js';
import { chipLabel, chipPaint, ChipRemove } from './chip-parts.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export interface AppliedFilter {
  readonly key: string;
  readonly value: string;
  readonly label: string;
}

export function FilterApplied({
  applied,
  label,
  removeLabel,
  opener,
  onRemove,
}: {
  readonly applied: readonly AppliedFilter[];
  readonly label: string;
  readonly removeLabel: string;
  readonly opener: OverlayOpenerRef;
  readonly onRemove: (filter: AppliedFilter) => void;
}): ReactElement {
  const theme = useComponentTheme('ki-chip');
  const { direction, tokens, typography } = theme;
  const paint = {
    ...chipPaint(theme, true, false, false),
    backgroundColor: tokens['ki-chip-input-bg'],
  };
  return (
    <View>
      <FieldGroupLabel
        role="group"
        label={label}
        hidden
        disabled={false}
        style={typography['body-1']}
      />
      <ScrollView
        horizontal
        role="list"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: tokens['ki-filter-bar-gap'] }}
      >
        {applied.map((filter) => {
          const key = JSON.stringify([filter.key, filter.value]);
          return (
            <View
              key={key}
              style={{ direction, flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}
            >
              <View style={paint}>
                {chipLabel(theme, true, tokens['ki-chip-input-fg'], filter.label)}
              </View>
              <ChipRemove
                label={removeLabel.replaceAll('{label}', () => filter.label)}
                onRemove={() => {
                  onRemove(filter);
                  focusOverlayTarget(opener.current);
                }}
              />
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
