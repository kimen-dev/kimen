import { numberFormatOptions } from '#kimen-shared/ki-format-number-options';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { resolveKiFormatNumberProps } from './generated/ki-format-number.js';
import type { KiFormatNumberProps } from './generated/ki-format-number.js';
import { useThemeContext } from './theme-context.js';

export type { KiFormatNumberProps } from './generated/ki-format-number.js';

/** Displays a localized finite number with tabular figures. */
export function KiFormatNumber(props: KiFormatNumberProps): ReactElement | null {
  const resolved = resolveKiFormatNumberProps(props);
  const { direction } = useThemeContext().value;
  const { value } = resolved;
  if (value === undefined || !Number.isFinite(value)) return null;

  try {
    // The device formatter may accept compact notation and produce a grouped number.
    const text = new Intl.NumberFormat(undefined, numberFormatOptions(resolved)).format(value);
    return (
      <Text style={{ direction, writingDirection: direction, fontVariant: ['tabular-nums'] }}>
        {text}
      </Text>
    );
  } catch {
    return null;
  }
}
