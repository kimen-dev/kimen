import { parseFormatDate } from '#kimen-shared/format-date';
import { describeRelativeTime } from '#kimen-shared/ki-relative-time-timing';
import { useCallback, useMemo } from 'react';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { useForegroundClock } from './foreground-clock.js';
import { resolveKiRelativeTimeProps } from './generated/ki-relative-time.js';
import type { KiRelativeTimeProps } from './generated/ki-relative-time.js';
import { useThemeContext } from './theme-context.js';

export type { KiRelativeTimeProps } from './generated/ki-relative-time.js';

/** Shows relative time, optionally refreshing as formatting boundaries pass. */
export function KiRelativeTime(props: KiRelativeTimeProps): ReactElement | null {
  const { date, numeric, sync, threshold, testID } = resolveKiRelativeTimeProps(props);
  const { direction } = useThemeContext().value;
  const snapshot = useMemo(() => ({ parsed: parseFormatDate(date), now: Date.now() }), [date]);
  const { parsed } = snapshot;
  const timestamp = parsed?.date.getTime();
  const nextDelay = useCallback(
    (now: number) =>
      timestamp === undefined
        ? undefined
        : describeRelativeTime(timestamp - now, threshold).nextDelay,
    [timestamp, threshold],
  );
  const canFormatRelative = typeof Intl.RelativeTimeFormat === 'function';
  const now = useForegroundClock(sync && canFormatRelative && timestamp !== undefined, nextDelay);
  if (!parsed || timestamp === undefined) return null;

  let absolute: string;
  try {
    absolute = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: parsed.calendarDate ? 'UTC' : undefined,
    }).format(parsed.date);
  } catch {
    return null;
  }
  const { value, unit } = describeRelativeTime(timestamp - (sync ? now : snapshot.now), threshold);
  let text = absolute;
  if (canFormatRelative && value !== undefined && unit !== undefined) {
    try {
      text = new Intl.RelativeTimeFormat(undefined, {
        numeric: numeric === 'always' ? 'always' : 'auto',
      }).format(value, unit);
    } catch {
      // The absolute date remains readable when the device lacks relative formatting.
    }
  }
  return (
    <Text
      testID={testID}
      accessibilityLabel={absolute}
      style={{ direction, writingDirection: direction }}
    >
      {text}
    </Text>
  );
}
