import { formatNumberWithFallback } from '#kimen-shared/ki-format-number-fallback';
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

  const text = formatNumberWithFallback(value, numberFormatOptions(resolved));
  return text === undefined ? null : (
    <Text
      testID={resolved.testID}
      style={{ direction, writingDirection: direction, fontVariant: ['tabular-nums'] }}
    >
      {text}
    </Text>
  );
}
