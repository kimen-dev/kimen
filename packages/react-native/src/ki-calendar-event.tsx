import { Fragment } from 'react';
import type { ReactElement } from 'react';

import { canonicalGenUiViews } from './genui-registry.js';
import { resolveKiCalendarEventProps } from './generated/ki-calendar-event.js';
import type { KiCalendarEventProps } from './generated/ki-calendar-event.js';

export type { KiCalendarEventProps } from './generated/ki-calendar-event.js';

/** Declares one event that its containing KiCalendar presents as an action. */
export function KiCalendarEvent(props: KiCalendarEventProps): ReactElement {
  const { eventId } = resolveKiCalendarEventProps(props);
  return <Fragment key={eventId} />;
}

canonicalGenUiViews.set(KiCalendarEvent, 'ki-calendar-event');
