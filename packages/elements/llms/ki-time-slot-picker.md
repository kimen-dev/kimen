# ki-time-slot-picker

> Available appointments organized by date in a named time zone.

## When to use

Offer a known set of booking times or meeting windows.

## When not to use

Use ki-date-picker or ki-time-input for unrestricted entry.

## Examples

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

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-time-slot-picker`: the default, only the tokens ki-time-slot-picker needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `confirm-label` (string, default 'Confirm'): Label for the confirmation action.
- `day-label` (string, default 'Day'): Label for the day selector.
- `disabled` (boolean, default false): Disable the picker.
- `duration` (number, default 30, minimum 1): Length in minutes for appointments without an explicit end.
- `empty-label` (string, default 'No available times'): Message when there are no available times.
- `invalid-label` (string, default 'Choose an available time.'): Message for a required selection or a slot that is no longer available.
- `label` (string, required, default 'Choose a time'): Heading and accessible name of the picker.
- `locale` (string | undefined): Locale for displayed dates and times, or the document's language.
- `name` (string | undefined): Form data key.
- `required` (boolean, default false): An appointment must be selected.
- `slots-json` (string | undefined, required): JSON array of appointments for declarative UIs.
- `slots-label` (string, default 'Times on {date}'): Group label template. Include {date} for the full selected date.
- `time-zone` (string, default 'UTC'): IANA time zone for display.
- `time-zone-label` (string, default 'Time zone'): Label for the time-zone selector.
- `time-zones` (string, default ''): Comma-separated IANA time zones offered by the selector.
- `value` (string, default ''): Selected ISO start, including its original offset.

## JavaScript properties

- `slots` (readonly KiTimeSlot[]): Appointments offered by the host. Takes precedence over slots-json.

## Slots

None.

## Parts

- `slot`: A selectable or booked time.
- `slots`: Group of slots for the displayed day.
- `summary`: Live range and time-zone summary.

## Events

- `ki-change` (CustomEvent<{ value: string }>): A user selected a different appointment.
- `ki-confirm` (CustomEvent<{ value: string }>): A user confirmed the selected start.

## Methods

None.

## CSS custom properties

- `--ki-button-border-width`: Border width (1px when enabled), drawn inside the padding so the label stays in place. Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-button-font-family`: font family used by the button component for font family. Default: `var(--ki-typography-family-body)`.
- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-outline-hover-bg`: Background of the hovered outline variant. Default: onmars `var(--ki-surface-s1)`, material3 `var(--ki-surface-s2)`.
- `--ki-button-outline-hover-border`: Border of the hovered outline variant. Default: `var(--ki-outline-control-hover)`.
- `--ki-button-outline-hover-fg`: Ink of the hovered outline variant. Default: `var(--ki-text-high-em)`.
- `--ki-button-outline-rest-bg`: Background of the outline variant at rest. Default: `var(--ki-surface-transparent)`.
- `--ki-button-outline-rest-border`: Visible outline of the outline variant at rest. Default: `var(--ki-outline-control)`.
- `--ki-button-outline-rest-fg`: Foreground of the outline variant at rest. Default: `var(--ki-text-high-em)`.
- `--ki-button-outline-selected-bg`: Background of the selected outline button toggle. Default: `var(--ki-surface-inverse-white)`.
- `--ki-button-outline-selected-border`: Border of the selected outline toggle. Default: `var(--ki-outline-none)`.
- `--ki-button-outline-selected-fg`: Foreground of the selected outline button toggle. Default: `var(--ki-text-inverse-black)`.
- `--ki-button-secondary-neutral-disabled-bg`: color used by the button component for secondary neutral disabled background. Default: `var(--ki-surface-disabled-low-em)`.
- `--ki-button-secondary-neutral-disabled-border`: color used by the button component for secondary neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-disabled-fg`: color used by the button component for secondary neutral disabled foreground. Default: `var(--ki-text-muted)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-line-height`: dimension used by the button component for sm line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-button-sm-padding-inline`: Border-inclusive inline inset at sm (8px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-md)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-toggle-selected-radius`: Pill shape for a selected text toggle button. Default: `var(--ki-radius-round)`.
- `--ki-card-bg`: Card background. Keep it distinct from the inset media surface. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-border-color`: Card border color. Set the border width to show an edge. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-none)`.
- `--ki-card-border-width`: dimension used by the card component for border width. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-card-fg`: color used by the card component for foreground. Default: `var(--ki-text-high-em)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-surface-pressed-overlay-inverse`: Pressed overlay for light-toned fills such as secondary buttons. It strengthens the hover overlay from 3% to 5% in either scheme. Default: onmars `light-dark(var(--ki-color-black-5),var(--ki-color-white-5))`, material3 `var(--ki-color-black-5)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-time-slot-picker-gap`: Space between times. Default: `var(--ki-layout-spacing-md)`.
- `--ki-time-slot-picker-slot-width`: Minimum column width. Default: `var(--ki-layout-spacing-21xl)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-title-2`: semantic dimension for typography line height title 2. Default: `var(--ki-font-line-height-title-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-title-2`: semantic dimension for typography size title 2. Default: `var(--ki-font-size-title-2)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
