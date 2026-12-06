import { useCallback, useRef } from 'react';
import type { ReactElement } from 'react';
import { ScrollView, View } from 'react-native';

import { ChipGroupItemContext } from './chip-group-context.js';
import { FieldGroupLabel } from './field-ui.js';
import { ChipControl } from './chip-control.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export interface AppliedFilter {
  readonly key: string;
  readonly value: string;
  readonly label: string;
}

function appliedFilterKey({ key, value }: AppliedFilter): string {
  return JSON.stringify([key, value]);
}

interface AppliedProps {
  readonly actions: Map<string, OverlayFocusTarget>;
  readonly removeLabel: string;
  readonly onRemove: (filter: AppliedFilter, focused: boolean) => void;
}

function FilterChip({
  filter,
  actions,
  removeLabel,
  onRemove,
}: AppliedProps & { filter: AppliedFilter }) {
  const key = appliedFilterKey(filter);
  const focused = useRef(false);
  const actionRef = useCallback(
    (node: OverlayFocusTarget | null) => {
      if (node) actions.set(key, node);
      else actions.delete(key);
    },
    [actions, key],
  );
  return (
    <View
      onFocusCapture={() => {
        focused.current = true;
      }}
      onBlurCapture={() => {
        focused.current = false;
      }}
    >
      <ChipGroupItemContext.Provider
        value={{
          type: 'input',
          moveEarlierLabel: undefined,
          moveLaterLabel: undefined,
          move: () => undefined,
          removed: () => undefined,
          actionRef,
        }}
      >
        <ChipControl
          label={filter.label}
          options={resolveKiChipProps({
            value: key,
            type: 'input',
            size: 'sm',
            removable: true,
            children: filter.label,
            removeAriaLabel: removeLabel.replaceAll('{label}', () => filter.label),
            onKiRemove: () => {
              onRemove(filter, focused.current);
              return false;
            },
          })}
        />
      </ChipGroupItemContext.Provider>
    </View>
  );
}

export function FilterApplied({
  applied,
  label,
  ...actions
}: AppliedProps & {
  readonly applied: readonly AppliedFilter[];
  readonly label: string;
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
        {applied.map((filter) => (
          <FilterChip key={appliedFilterKey(filter)} filter={filter} {...actions} />
        ))}
      </ScrollView>
    </View>
  );
}
