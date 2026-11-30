# ki-calendar-event examples

Declare one scheduled event in a calendar.

```html
<ki-calendar date="2026-11-18" view="month" locale="en-GB">
  <ki-calendar-event event-id="review" heading="Design review" start="2026-11-18T14:30" calendar="Design"></ki-calendar-event>
  <ki-calendar-event event-id="deploy" heading="Deploy window" start="2026-11-18T15:00" calendar="Engineering"></ki-calendar-event>
  <ki-calendar-event event-id="retro" heading="Sprint retrospective" start="2026-11-18T16:00" calendar="Team"></ki-calendar-event>
  <ki-calendar-event event-id="offsite" heading="Offsite" start="2026-11-24" end="2026-11-26" calendar="Team"></ki-calendar-event>
</ki-calendar>
```

Supply an `event-id`, `heading`, and `start`. The optional `end` is exclusive. Events with the same `calendar` value share their category mark.
