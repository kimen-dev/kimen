# ki-calendar

> Shows scheduled events in a locale-aware month, week, or day view.

## When to use

Browse events and activate an event to inspect or edit it.

## When not to use

Use ki-date-picker for date entry or selection.

## Examples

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

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-calendar`: the default, only the tokens ki-calendar needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `all-day-label` (string, default 'All day'): Localized name of an all-day event.
- `continues-label` (string, default 'Continues'): Localized timing for an event continuing through this day.
- `continues-until-label` (string, default 'Continues until {time}'): Localized timing for an event ending on this day. Supply {time}.
- `date` (string | undefined): Local Gregorian ISO date shown in the view. Defaults to today.
- `day-label` (string, default 'Day'): Localized day option.
- `first-day-of-week` (number | undefined, minimum 0, maximum 6): First weekday, from 0 (Sunday) to 6 (Saturday).
- `locale` (string | undefined): Language tag for days, months, numbers and times.
- `month-label` (string, default 'Month'): Localized month option.
- `more-label` (string, default '+{count} more'): Localized overflow template.
- `next-label` (string, default 'Next period'): Localized next-period action.
- `previous-label` (string, default 'Previous period'): Localized previous-period action.
- `today-label` (string, default 'Today'): Localized shortcut to the current date.
- `view` ("day" | "month" | "week", default 'month'): Calendar density and navigation period.
- `view-label` (string, default 'View'): Localized name of the view selector.
- `week-label` (string, default 'Week'): Localized week option.

## JavaScript properties

- `events` (KiCalendarEventData[]): Scheduled events. Takes precedence over declarative children.

## Slots

- (default): Direct ki-calendar-event children when the events property is absent.

## Parts

- `day`: Day number, including the current-date tint.
- `event`: Event action.
- `grid`: Calendar grid frame.

## Events

- `ki-event-activate` (CustomEvent<{ id: string }>): Reports the chosen event ID.
- `ki-range-change` (CustomEvent<KiCalendarRange>): Reports the visible interval when it changes. The end is exclusive.

## Methods

None.

## CSS custom properties

- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-calendar-bg`: Calendar surface. Default: `var(--ki-card-bg)`.
- `--ki-calendar-cell-min-block`: Minimum day height. Default: `var(--ki-space-18xl)`.
- `--ki-calendar-event-mark-size`: Event mark size. Default: `var(--ki-space-sm)`.
- `--ki-calendar-fg`: Calendar text. Default: `var(--ki-card-fg)`.
- `--ki-calendar-line-color`: Grid lines. Default: `var(--ki-outline-low-em)`.
- `--ki-calendar-padding`: Calendar container inset. Default: `var(--ki-card-padding-block)`.
- `--ki-calendar-radius`: Grid corner. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-md)`.
- `--ki-calendar-series-1`: Event series 1. Default: `var(--ki-text-high-em)`.
- `--ki-calendar-series-2`: Event series 2. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-calendar-series-3`: Event series 3. Default: `var(--ki-text-med-em)`.
- `--ki-calendar-series-4`: Event series 4. Default: `var(--ki-outline-control)`.
- `--ki-calendar-today-bg`: Current day tint. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-calendar-today-fg`: Current day text. Default: `var(--ki-text-primary-on-primary-light)`.
- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-status-radius`: Corner radius of the dot. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-surface-s1`: semantic color for surface s1. Default: onmars `light-dark(var(--ki-color-gray-50),var(--ki-color-dark-900))`, material3 `light-dark(#f7f2fa,#1d1b20)`.
- `--ki-text-supporting`: Supporting text of an enabled control: field labels, placeholders, list secondary lines, quiet button labels and unselected tabs. A role, distinct from the med-em emphasis step it resolves to, so a mode can strengthen enabled supporting text without touching the disabled ink that also draws from med-em (directly, or through text.muted). Default: `var(--ki-text-med-em)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-display`: semantic font family for typography family display. Default: `var(--ki-font-family-display)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-title-2`: semantic dimension for typography size title 2. Default: `var(--ki-font-size-title-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
- `--ki-typography-weight-display-normal`: Normal display weight. Onmars uses only 500. Default: onmars `var(--ki-font-weight-body-normal)`, material3 `var(--ki-font-weight-display-normal)`.
