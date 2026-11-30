# ki-calendar examples

Browse scheduled events in month, week and day views.

```html
<ki-calendar date="2026-11-18" view="month" locale="en-GB">
  <ki-calendar-event event-id="review" heading="Design review" start="2026-11-18T14:30" calendar="Design"></ki-calendar-event>
  <ki-calendar-event event-id="deploy" heading="Deploy window" start="2026-11-18T15:00" calendar="Engineering"></ki-calendar-event>
  <ki-calendar-event event-id="retro" heading="Sprint retrospective" start="2026-11-18T16:00" calendar="Team"></ki-calendar-event>
  <ki-calendar-event event-id="offsite" heading="Offsite" start="2026-11-24" end="2026-11-26" calendar="Team"></ki-calendar-event>
</ki-calendar>
```

Use Gregorian ISO dates. All-day events use a date alone. Timed events accept local wall time or an explicit offset, and the calendar displays times in the viewer's time zone. End dates and times are exclusive. Set the JavaScript `events` property or declare `ki-calendar-event` children.

The calendar starts weeks according to `locale`. Override the start with `first-day-of-week` from 0 for Sunday to 6 for Saturday. Arrow keys move between days. Home and End go to the ends of the week. Page Up and Page Down move by the visible period. Enter or F2 enters a day's event actions, and Escape returns to the day.

Use `ki-range-change` to load a visible interval. It reports inclusive `start` and exclusive `end` dates. `ki-event-activate` reports the selected event ID.
