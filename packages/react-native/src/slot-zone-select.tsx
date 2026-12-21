import type { ReactElement } from 'react';
import { KiSelect } from './ki-select.js';
import { KiOption } from './ki-option.js';

interface SlotZoneSelectProps {
  readonly label: string;
  readonly value: string;
  readonly disabled: boolean;
  readonly zones: readonly string[];
  readonly onChange: (value: string) => void;
}

/** Load the modal picker only for appointments that offer a choice of zone. */
export function SlotZoneSelect({
  label,
  value,
  disabled,
  zones,
  onChange,
}: SlotZoneSelectProps): ReactElement {
  return (
    <KiSelect
      size="sm"
      label={label}
      value={value}
      disabled={disabled}
      onChange={(detail) => {
        onChange(detail.value);
      }}
    >
      {zones.map((item) => (
        <KiOption key={item} value={item}>
          {item}
        </KiOption>
      ))}
    </KiSelect>
  );
}
