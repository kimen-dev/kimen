# ki-calendar-event

> Declares one event in a ki-calendar.

## When to use

Supply calendar events in HTML or in a guarded UI spec.

## When not to use

Use a ki-calendar for the interactive schedule itself.

## Examples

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

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-calendar-event`: the default, only the tokens ki-calendar-event needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `calendar` (string | undefined): Calendar name shared by events in the same category.
- `end` (string | undefined): Exclusive end date or timestamp.
- `event-id` (string | undefined, required): Stable application ID. In HTML, the host id also works.
- `heading` (string, required, default ''): Event title.
- `start` (string, required, default ''): A Gregorian ISO date or timestamp.

## JavaScript properties

None.

## Slots

None.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

None.
