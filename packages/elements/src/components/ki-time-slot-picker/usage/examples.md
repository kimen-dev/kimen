# Using ki-time-slot-picker

Set `slots` in JavaScript or supply the same array as `slots-json` in
declarative UIs. Use ISO starts and ends with an explicit offset. When an end
is omitted, `duration` supplies the length in minutes. A booked time stays
visible and cannot be selected. To switch display zones, list the offered
IANA zones in `time-zones`.

The arrows move focus among available slots, skipping booked times. Home
and End move to the first and last available appointments. Enter or Space
selects a slot. The summary announces the chosen range and zone.
`ki-change` reports a new selection, `ki-confirm` reports confirmation, and
native form data carries the selected start exactly as supplied. If the clock
repeats a local time, slot labels and ranges show the UTC offsets.

```html
<ki-time-slot-picker label="Book a demo" name="appointment" locale="en-GB"
  time-zone="Europe/Madrid" time-zones="Europe/Madrid,UTC" duration="30"
  slots-json='[{"start":"2026-12-01T08:00:00Z","available":true},{"start":"2026-12-01T08:30:00Z","available":false},{"start":"2026-12-01T09:00:00Z","available":true},{"start":"2026-12-01T09:30:00Z","available":true},{"start":"2026-12-02T09:00:00Z","available":true},{"start":"2026-12-03T09:00:00Z","available":false}]'></ki-time-slot-picker>
```
