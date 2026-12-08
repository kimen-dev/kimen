# ki-form

> A native form with a field grid, accessible errors, and optional schema-driven fields.

## When to use

Group authored controls or request a small set of typed answers.

## When not to use

Use ki-wizard for a sequence of separately validated steps.

## Examples

# Using ki-form

Use named native or Kimen fields in the default slot. Use fieldsets with legends
to group related controls. Set `field-grid` to arrange direct fields in columns.
Built-in Submit validates the fields and emits a submission on click or Enter
from a single-line field. Reset restores native field defaults. To supply your
own native submit or reset controls, place them in the `actions` slot.

An invalid submission announces a summary and focuses the first invalid field.
A valid `ki-submit` supplies `event.detail.formData`, including repeated field
names and files. In a guarded spec, bind an action to the form and use
`collect` to name which field nodes supply action data.

For schema mode, set the `schema` property to an object schema with scalar
fields and optional defaults. Set `value` to supply initial answers. Accepting
the form also emits `ki-respond` with typed answers in `content`. Decline and
Cancel return their respective actions without content.

```html
<ki-form heading="Contact details" message="Tell us where to send the receipt." field-grid>
  <ki-input label="Name" name="name" value="Alex" required></ki-input>
  <ki-input label="Email" name="email" type="email" required></ki-input>
</ki-form>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-form`: the default, only the tokens ki-form needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `cancel-label` (string, default 'Cancel'): Label for the schema-form cancel action.
- `cancelled-label` (string, default 'Request cancelled'): Announcement after cancelling the request.
- `choose-label` (string, default 'Choose'): Placeholder for a schema choice menu.
- `decline-label` (string, default 'Decline'): Label for the schema-form decline action.
- `declined-label` (string, default 'Request declined'): Announcement after declining the request.
- `errors-label` (string, default 'Check the following fields'): Error summary heading.
- `field-grid` (boolean, default false): Arrange fields in columns when space permits.
- `heading` (string | undefined): Optional form heading.
- `integer-label` (string, default 'Enter a whole number.'): Error shown when a schema integer contains a fraction.
- `max-length-label` (string, default 'Enter no more than {limit} characters.'): Error for a schema answer longer than the {limit} character maximum.
- `message` (string | undefined): Supporting text above the fields.
- `min-length-label` (string, default 'Enter at least {limit} characters.'): Error for a schema answer shorter than the {limit} character minimum.
- `reset-label` (string, default 'Reset'): Label for the authored-form reset action.
- `show-actions` (boolean, default true): Show the form footer and its actions.
- `submit-label` (string, default 'Submit'): Label for the submit action.
- `submitted-label` (string, default 'Form submitted'): Announcement after a successful submission.

## JavaScript properties

- `schema` (KiFormSchema): Field definitions used in schema mode.
- `value` (KiFormContent): Current schema answers. Assign an object to override the field defaults.

## Slots

- (default): Form fields and fieldsets in document order.
- `actions`: Custom actions that replace the built-in footer.

## Parts

None.

## Events

- `ki-respond` (CustomEvent<KiFormResponse>): Schema form outcome. Only an accepted response carries answers.
- `ki-submit` (CustomEvent<KiFormSubmission>): Valid submission with native data, including repeated names and files.

## Methods

- `getFormData()` (Promise<FormData>): Snapshot of the native form's current successful controls.
- `validate(focus)` (Promise<boolean>): Check every control and show the summary. Focus the first error by default.

## CSS custom properties

- `--ki-card-bg`: Card background. Keep it distinct from the inset media surface. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-border-color`: Card border color. Set the border width to show an edge. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-none)`.
- `--ki-card-border-width`: dimension used by the card component for border width. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-card-fg`: color used by the card component for foreground. Default: `var(--ki-text-high-em)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-form-field-min`: Minimum field column width. Default: `var(--ki-menu-min-inline-size)`.
- `--ki-form-gap`: Space between fields. Default: `var(--ki-layout-spacing-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-title-2`: semantic dimension for typography line height title 2. Default: `var(--ki-font-line-height-title-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-title-2`: semantic dimension for typography size title 2. Default: `var(--ki-font-size-title-2)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
