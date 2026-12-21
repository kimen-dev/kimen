# Date and time composites

Use `KiDatePicker` for a date or range, `KiTimeInput` for a local time of day,
and `KiTimeSlotPicker` for appointments with a specific start and time zone.
Import each component, its matching theme group, and the supporting groups
from the same brand. Supply the `ki-form` group when rendering the example
inside `KiForm`.

| Component | Theme groups |
| --- | --- |
| `KiDatePicker` | `ki-date-picker`, `ki-input` |
| `KiTimeInput` | `ki-time-input`, `ki-input` |
| `KiTimeSlotPicker` | `ki-time-slot-picker`, `ki-button`, `ki-spinner`, `ki-segmented-control`, plus `ki-select` and `ki-option` for multiple time zones |

```tsx
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiForm } from '@kimen/react-native/ki-form';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
import { KiTimeSlotPicker } from '@kimen/react-native/ki-time-slot-picker';

<KiForm onKiSubmit={({ values }) => saveBooking(values)}>
  <KiDatePicker label="Stay" name="stay" locale="en-GB" mode="range" confirm required />
  <KiTimeInput label="Arrival" name="arrival" lang="en-GB" min="08:00" max="18:00" />
  <KiTimeSlotPicker
    label="Check-in appointment"
    name="appointment"
    locale="en-GB"
    timeZone="Europe/Madrid"
    timeZones="Europe/Madrid,UTC"
    slots={[
      { start: '2026-12-01T10:00:00+01:00', available: true },
      { start: '2026-12-01T10:30:00+01:00', available: false },
    ]}
  />
</KiForm>
```

A date range submits one `YYYY-MM-DD/YYYY-MM-DD` string, a time submits
`HH:mm`, and an appointment submits the original ISO start. An omitted
`value` lets the field keep its own selection and reset with the form. When
you pass `value`, update it from `onKiChange` and restore it from your own
state on reset. Controlled updates change the display silently. The date
and time editors send `onInput` before their completion callbacks on a
changed commit. The time editor also supports the standard `onChange`.

## Exact locale subdivisions

On devices without locale week data, `KiDatePicker` and `KiCalendar` use the
territory prefix of a locale subdivision. To validate full `rg` and `sd`
subdivision codes and resolve CLDR aliases, call this once before rendering
either component.

```ts
import { registerLocaleSubdivisions } from '@kimen/react-native/locale-subdivisions';

registerLocaleSubdivisions();
```

With registration, an invalid subdivision such as `en-US-u-rg-gbfoo` leaves
Sunday as the first day of the week. The subdivision table enters the app
bundle through the opt-in entry. Week data supplied by the device and an
explicit `firstDayOfWeek` keep their precedence.

Use the light and dark schemes to review an empty editor, a provisional and
completed range, an invalid edit with its error visible, a selected time,
and a grid with selected and booked appointments. The increased-contrast
mode uses the same component groups. Each available action is a separate
native target and is activated through the platform. Calendar and time
modals close through their visible action, outside dismissal, Android Back
or the iOS accessibility escape gesture. Screen-reader focus returns to
the opening action when it still exists.
