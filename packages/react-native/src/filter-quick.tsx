import { isSelected } from '#kimen-shared/ki-filter-bar-state';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { ChipControl } from './chip-control.js';
import { FieldGroupLabel } from './field-ui.js';
import type { KiFilterDefinition, KiFilterValue } from './generated/ki-filter-bar.js';
import { resolveKiChipProps } from './generated/ki-chip.js';
import { useComponentTheme } from './theme-context.js';

interface QuickProps {
  filter: KiFilterDefinition;
  selected: KiFilterValue[string] | undefined;
  onToggle: (value: string, selected: boolean) => void;
}

export function FilterQuick({ filter, selected, onToggle }: QuickProps): ReactElement {
  const { tokens, direction, typography } = useComponentTheme('ki-chip-group');
  return (
    <View style={{ direction }}>
      <FieldGroupLabel
        role="group"
        label={filter.label}
        hidden={false}
        disabled={false}
        style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-chip-group-gap'] }}>
        {filter.options.map(({ value, label }) => (
          <ChipControl
            key={value}
            label={label.trim()}
            options={resolveKiChipProps({
              type: 'filter',
              value,
              size: 'sm',
              children: label,
              selected: isSelected(selected, value),
              onKiChange: (detail) => {
                onToggle(value, detail.selected);
              },
            })}
          />
        ))}
      </View>
    </View>
  );
}
