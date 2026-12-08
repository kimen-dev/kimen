import { parseFormatDate } from '#kimen-shared/format-date';
import { canonicalFormatLocale } from '#kimen-shared/format-locale';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { resolveKiFormatDateProps } from './generated/ki-format-date.js';
import type { KiFormatDateProps } from './generated/ki-format-date.js';
import { useThemeContext } from './theme-context.js';

export type { KiFormatDateProps } from './generated/ki-format-date.js';

/** Displays a localized ISO date or timestamp. */
export function KiFormatDate(props: KiFormatDateProps): ReactElement | null {
  const { date, dateStyle, timeStyle, timeZone, locale, testID } = resolveKiFormatDateProps(props);
  const { direction } = useThemeContext().value;
  const parsed = parseFormatDate(date);
  if (!parsed) return null;

  try {
    const text = new Intl.DateTimeFormat(canonicalFormatLocale(locale), {
      dateStyle: dateStyle ?? (timeStyle ? undefined : 'medium'),
      timeStyle,
      timeZone: parsed.calendarDate ? 'UTC' : timeZone,
    }).format(parsed.date);
    return (
      <Text testID={testID} style={{ direction, writingDirection: direction }}>
        {text}
      </Text>
    );
  } catch {
    return null;
  }
}
