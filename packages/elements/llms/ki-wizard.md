# ki-wizard

> An ordered form with step-by-step validation and progress.

## When to use

Guide a person through a setup or other multi-step task.

## When not to use

Use ki-form for one short form or ki-stepper for passive progress.

## Examples

# Using ki-wizard

Give each direct step a stable `step-id` and a visible label. Read or set
`current` to identify a step. Back preserves entered answers. Next checks the
current step in linear mode. Finish validates every step and emits their native
entries as `event.detail.formData` on `ki-finish`. If an earlier step has an
error, the wizard returns to that step and focuses the first invalid field.

The active step is a named region. Navigation focuses the new heading and
the status text reports progress. Set `steps` in JavaScript to supply an
ordered array of IDs and labels with optional field schemas.

In a guarded spec, author steps as child nodes and bind Finish with
`collect` to identify the fields included in the action.

```html
<ki-wizard label="Set up a workspace">
  <ki-wizard-step step-id="workspace" label="Workspace" description="Give your workspace a name.">
    <ki-input name="workspace" label="Name" value="Studio" required></ki-input>
  </ki-wizard-step>
  <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
</ki-wizard>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-wizard`: the default, only the tokens ki-wizard needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `back-label` (string, default 'Back'): Text for the back action.
- `choose-label` (string, default 'Choose'): Placeholder for a generated schema choice menu.
- `count-label` (string, default 'Step {current} of {total}'): Step count with {current} and {total} placeholders.
- `current` (string | undefined): Active step identifier. Defaults to the first step.
- `current-label` (string, default 'Current'): Progress label for the current step.
- `done-label` (string, default 'Completed'): Progress label for a completed step.
- `error-label` (string, default 'Check this step'): Progress label for an invalid step.
- `finish-label` (string, default 'Finish'): Text for the finish action.
- `integer-label` (string, default 'Enter a whole number.'): Error shown when a generated schema integer contains a fraction.
- `label` (string, required, default 'Setup'): Name of the progress indicator.
- `linear` (boolean, default true): Require a valid current step before moving forward.
- `max-length-label` (string, default 'Enter no more than {limit} characters.'): Error for a schema answer longer than the {limit} character maximum.
- `min-length-label` (string, default 'Enter at least {limit} characters.'): Error for a schema answer shorter than the {limit} character minimum.
- `next-label` (string, default 'Next'): Text for the next action.
- `status-label` (string | undefined): Optional localized trailing status, such as a saved-draft message.
- `upcoming-label` (string, default 'Not started'): Progress label for an incomplete step.

## JavaScript properties

- `steps` (readonly KiWizardItem[]): Steps with generated fields. Omit to use authored steps.

## Slots

- (default): Direct ki-wizard-step children in task order.

## Parts

- `footer`: Progress text and navigation actions.

## Events

- `ki-finish` (CustomEvent<KiFormSubmission>): Emitted with the native form entries of every step once all are valid.
- `ki-step-change` (CustomEvent<{ current: string }>): Emitted after the user moves to another step.

## Methods

None.

## CSS custom properties

- `--ki-card-bg`: Card background. Keep it distinct from the inset media surface. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-border-color`: Card border color. Set the border width to show an edge. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-outline-none)`.
- `--ki-card-border-width`: dimension used by the card component for border width. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-card-fg`: color used by the card component for foreground. Default: `var(--ki-text-high-em)`.
- `--ki-card-footer-padding`: dimension used by the card component for footer padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-wizard-footer-border`: Rule above wizard actions. Default: `var(--ki-outline-control)`.
- `--ki-wizard-gap`: Space between wizard regions. Default: `var(--ki-layout-spacing-7xl)`.
