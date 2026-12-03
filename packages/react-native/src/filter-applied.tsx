import type { ReactElement } from 'react';
import { ScrollView, View } from 'react-native';

import { FieldGroupLabel } from './field-ui.js';
import { KiChip } from './ki-chip.js';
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
  const { tokens, typography } = useComponentTheme();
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
            <KiChip
              key={key}
              value={key}
              type="input"
              size="sm"
              removable
              removeAriaLabel={removeLabel.replaceAll('{label}', () => filter.label)}
              onKiRemove={() => {
                onRemove(filter);
                focusOverlayTarget(opener.current);
                return false;
              }}
            >
              {filter.label}
            </KiChip>
          );
        })}
      </ScrollView>
    </View>
  );
}
