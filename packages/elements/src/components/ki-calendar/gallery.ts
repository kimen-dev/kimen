import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const month = `<ki-calendar date="2026-11-18" view="month" locale="en-GB">
  <ki-calendar-event event-id="review" heading="Design review" start="2026-11-18T14:30" calendar="Design"></ki-calendar-event>
  <ki-calendar-event event-id="deploy" heading="Deploy window" start="2026-11-18T15:00" calendar="Engineering"></ki-calendar-event>
  <ki-calendar-event event-id="retro" heading="Sprint retrospective" start="2026-11-18T16:00" calendar="Team"></ki-calendar-event>
  <ki-calendar-event event-id="offsite" heading="Offsite" start="2026-11-24" end="2026-11-26" calendar="Team"></ki-calendar-event>
</ki-calendar>`;
export const calendarExamples = {
  month,
  week: `<ki-calendar date="2026-11-18" view="week" locale="en-GB">
  <ki-calendar-event event-id="review" heading="Design review" start="2026-11-18T14:30" calendar="Design"></ki-calendar-event>
  <ki-calendar-event event-id="deploy" heading="Deploy window" start="2026-11-18T15:00" calendar="Engineering"></ki-calendar-event>
  <ki-calendar-event event-id="retro" heading="Sprint retrospective" start="2026-11-18T16:00" calendar="Team"></ki-calendar-event>
  <ki-calendar-event event-id="offsite" heading="Offsite" start="2026-11-24" end="2026-11-26" calendar="Team"></ki-calendar-event>
</ki-calendar>`,
  day: `<ki-calendar date="2026-11-18" view="day" locale="en-GB">
  <ki-calendar-event event-id="review" heading="Design review" start="2026-11-18T14:30" calendar="Design"></ki-calendar-event>
  <ki-calendar-event event-id="deploy" heading="Deploy window" start="2026-11-18T15:00" calendar="Engineering"></ki-calendar-event>
  <ki-calendar-event event-id="retro" heading="Sprint retrospective" start="2026-11-18T16:00" calendar="Team"></ki-calendar-event>
  <ki-calendar-event event-id="offsite" heading="Offsite" start="2026-11-24" end="2026-11-26" calendar="Team"></ki-calendar-event>
</ki-calendar>`,
};
export default { html: calendarExamples.month, width: 820 } satisfies VisualGallery;
