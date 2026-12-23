# ki-date-picker

> A locale-aware date field with an anchored keyboard-operable calendar.

## When to use

Choose a nearby date or date range when the weekday matters, such as
a booking, a deadline or a schedule.

## When not to use

Enter a known distant date, such as a birth date, or choose a time.

## Examples

# DatePicker examples

## Choose a departure date

```html
<ki-date-picker label="Departure" name="departure" locale="en-GB" required
  help-text="Enter a date in DD/MM/YYYY format." min="2026-11-10">
</ki-date-picker>
```

Typing `20/11/2026` and pressing Enter emits
`ki-change` with `{ "value": "2026-11-20" }`.

## Apply a stay range

```html
<ki-date-picker label="Stay" name="stay" mode="range" confirm
  value="2026-11-12/2026-11-16" locale="en-GB"
  min="2026-11-10" max="2026-11-30">
</ki-date-picker>
```

Pick two endpoints and activate Apply to save the range. The form receives
one `stay` entry with the date pair.

## Text that is not a date

The field keeps text it cannot read as a date within its bounds so the
person can correct it, shows its own message (`error-text`, else
`invalid-date-label`) once the person leaves the field or presses Enter, and
stays invalid, so its form cannot submit it. It fires no `ki-change`, and
`value` keeps the last date it saved. Clearing a saved date is a change: it
fires `ki-change` with `{ "value": "" }`.

## An error from the application

Set `custom-error` to show the application's verdict on the submitted date,
such as an availability check. The field is invalid, blocks its form and is
announced as invalid at once. The person's next edit of the text or pick of
another date withdraws the error. Remove the attribute when a new attempt
starts: setting the same text again while it is still set shows nothing.

```html
<ki-date-picker label="Departure" name="departure" locale="en-GB" value="2026-12-24"
  custom-error="No flights on that day.">
</ki-date-picker>
```

## Hide the label in a toolbar

Use `label-hidden` when the layout already identifies the field, such as one
control in a filter row. The label leaves the screen but stays the accessible
name; help and error text stay visible. Keep the required `label`.

```html
<ki-date-picker label="Departure" label-hidden name="departure" help-text="Local time"></ki-date-picker>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-date-picker`: the default, only the tokens ki-date-picker needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `apply-label` (string, default 'Apply'): Localized label of the confirmation button that saves a complete draft.
- `cancel-label` (string, default 'Cancel'): Localized label of the confirmation button that discards a draft.
- `change-label` (string, default 'Change date, {date}'): Localized name of the trigger when a date is saved. Use {date} for the current selection.
- `choose-label` (string, default 'Choose date'): Localized name of the calendar dialog and of the trigger when no date is saved.
- `confirm` (boolean, default false): Require Apply before saving picks made in the calendar.
- `custom-error` (string | undefined): An error of the application's own, such as a server-side verdict on the submitted date ("No flights on that day"). While it holds text the field is invalid, blocks its form, shows the text in place of the help text at once and is announced as invalid. It stops counting at the person's next edit of the text or pick of another date, or when the form is reset, so it never blocks the corrected answer. It outranks `error-text`. When to use: report a verdict from a declarative spec, a live update or a framework binding. Remove it when a new attempt starts. When NOT to use: do not use it for a missing, unreadable or out-of-bounds date, which the field reports itself; `error-text` words those. Setting the same text again while the prop still holds it shows nothing: remove it first, then set it again.
- `disabled` (boolean, default false): Disables the text entry and calendar button and excludes the field from form data.
- `error-text` (string | undefined): Overrides the message shown when a date is missing, invalid or outside the bounds. A `custom-error` outranks it.
- `first-day-of-week` (number | undefined, minimum 0, maximum 6): First weekday, where Sunday is 0 and Saturday is 6. Defaults to the locale's week start.
- `help-text` (string | undefined): A format hint or explanation read with the field. It is replaced by a visible error.
- `invalid-date-label` (string, default 'Enter a valid date within the allowed range.'): Localized fallback message for an impossible, incomplete or out-of-bounds date.
- `label` (string, required): Visible text and accessible name of the date field. Provide a label for every field.
- `label-hidden` (boolean | undefined, default false): Hides the label visually while keeping it as the field's accessible name. When to use: the layout already identifies the field, such as a table filter.
- `locale` (string | undefined): BCP 47 language tag for localized dates and weekday order. Defaults to the page language.
- `max` (string | undefined): Latest selectable date, inclusive. Use YYYY-MM-DD.
- `min` (string | undefined): Earliest selectable date, inclusive. Use YYYY-MM-DD.
- `mode` ("range" | "single", default 'single'): Select one date or a range with a start and an end date.
- `name` (string | undefined): Form-data key. A range is submitted as a single value.
- `next-month-label` (string, default 'Next month'): Localized accessible name of the next-month button.
- `previous-month-label` (string, default 'Previous month'): Localized accessible name of the previous-month button.
- `required` (boolean, default false): Requires a complete date or pair of dates for native form submission.
- `value` (string, default ''): Current ISO date, ISO start/end pair or empty string. The value attribute is the reset default.

## JavaScript properties

None.

## Slots

None.

## Parts

- `day`: Date button in the calendar grid.
- `error`: Live constraint message replacing help when the field is invalid.
- `field`: Enclosure of the text field and calendar button.
- `grid`: Calendar grid with localized weekdays and date buttons.
- `help`: Help text associated with the input.
- `input`: Native text entry for a localized date or range.
- `label`: Visible label and accessible name of the text field.
- `month`: Live month and year heading.
- `popup`: Anchored non-modal calendar dialog.
- `trigger`: Button that opens and closes the calendar.

## Events

- `ki-change` (CustomEvent<DatePickerChangeDetail>): Reports a changed, committed value in canonical ISO form. Use this for calendar and typed changes.
- `input` (Event): Native input on text edits and composed input on calendar selection.
- `change` (Event): Composed change after that commit.

## Methods

None.

## CSS custom properties

- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-control-radius-track`: Corner radius of a track containing adjacent controls. Default: `var(--ki-radius-component-md)`.
- `--ki-control-size-sm`: Small control track height, 32 CSS px at the default root size. Default: `var(--ki-space-10xl)`.
- `--ki-control-size-touch`: Touch target size for controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-date-picker-backdrop-filter`: Complete filter behind the calendar. Default: `var(--ki-effect-no-backdrop-filter)`.
- `--ki-date-picker-bg`: Fill of the calendar dialog. Default: `var(--ki-surface-raised)`.
- `--ki-date-picker-bg-image`: Optional image layered over the calendar fill. Default: `var(--ki-surface-image-none)`.
- `--ki-date-picker-border`: Calendar surface edge. Default: `var(--ki-outline-low-em)`.
- `--ki-date-picker-day-hover-bg`: Hover fill of an available unselected day. Default: `var(--ki-surface-s3)`.
- `--ki-date-picker-day-hover-fg`: Ink on the hover fill. Default: `var(--ki-text-high-em)`.
- `--ki-date-picker-day-radius`: Radius of a day and the ends of a range. Default: `var(--ki-control-radius-item)`.
- `--ki-date-picker-day-size`: Default size of a day target. Default: `var(--ki-control-size-md)`.
- `--ki-date-picker-fg`: Default calendar text. Default: `var(--ki-text-high-em)`.
- `--ki-date-picker-field-bg`: Fill of the text field. Default: onmars `var(--ki-input-rest-bg)`, material3 `var(--ki-surface-s2)`.
- `--ki-date-picker-field-fg`: Text, icon and caret of the field. Default: `var(--ki-text-high-em)`.
- `--ki-date-picker-heading-family`: Family of the calendar month heading. Default: `var(--ki-typography-family-heading)`.
- `--ki-date-picker-nav-disabled-fg`: Ink of unavailable month arrows. Default: `var(--ki-text-muted)`.
- `--ki-date-picker-outside-bg`: Fill behind dates in neighboring months. Default: `var(--ki-surface-raised)`.
- `--ki-date-picker-outside-fg`: Ink of dates in neighboring months. Default: `var(--ki-text-supporting)`.
- `--ki-date-picker-radius`: Calendar popup corner radius. Default: onmars `var(--ki-popover-radius)`, material3 `var(--ki-menu-layout-surface-radius)`.
- `--ki-date-picker-range-bg`: Fill of the span between selected endpoints. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-date-picker-range-fg`: Text of dates within the span. Default: `var(--ki-text-primary-on-primary-light)`.
- `--ki-date-picker-selected-bg`: Fill of a chosen day or range endpoint. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-date-picker-selected-fg`: Text of a chosen day or range endpoint. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-date-picker-shadow`: Calendar popup elevation. Default: `var(--ki-elevation-e3)`.
- `--ki-date-picker-today-border`: Outline of the current date. Default: `var(--ki-outline-primary-high-em)`.
- `--ki-date-picker-weekday-bg`: Fill behind weekday names. Default: `var(--ki-surface-raised)`.
- `--ki-date-picker-weekday-fg`: Ink of weekday names. Default: `var(--ki-text-supporting)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-glyph-size-md`: Medium glyph for body content (20px at the default root size). Default: `var(--ki-space-5xl)`.
- `--ki-input-disabled-bg`: color used by the input component for disabled background. Default: `var(--ki-surface-disabled-base-em)`.
- `--ki-input-disabled-border`: color used by the input component for disabled border. Default: `var(--ki-outline-low-em)`.
- `--ki-input-disabled-fg`: Text color of the disabled field. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-input-disabled-label-fg`: color used by the input component for disabled label foreground. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-input-height`: Minimum height of the medium input (40px). The field can grow with the text. Default: onmars `var(--ki-space-12xl)`, material3 `var(--ki-space-14xl)`.
- `--ki-input-rest-label-fg`: Field label color at rest. Default: `var(--ki-text-supporting)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-lg`: The lg spacing step for a stack or grid gap. Default: `var(--ki-space-lg)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-outline-control`: Outline for empty controls such as fields, checkboxes, radios and switches. Keep at least 3:1 against supported surfaces (s0–s2). Default: onmars `light-dark(#86827b,#7f7c77)`, material3 `light-dark(#79747e,#938f99)`.
- `--ki-outline-danger-high-em`: semantic color for outline danger high em. Default: onmars `light-dark(var(--ki-color-danger-500),var(--ki-color-danger-300))`, material3 `light-dark(#b3261e,#f2b8b5)`.
- `--ki-surface-transparent`: Transparent surface backing for a background image that carries its own opacity. Default: `var(--ki-color-transparent-black)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-supporting`: Supporting text of an enabled control: field labels, placeholders, list secondary lines, quiet button labels and unselected tabs. A role, distinct from the med-em emphasis step it resolves to, so a mode can strengthen enabled supporting text without touching the disabled ink that also draws from med-em (directly, or through text.muted). Default: `var(--ki-text-med-em)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
