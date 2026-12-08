# ki-wizard-step

> A named form step for a wizard.

## When to use

Place directly inside ki-wizard. Supply a label and either fields or a schema.

## When not to use

Use ki-form for a standalone form.

## Examples

# Using ki-wizard-step

Place steps directly inside `ki-wizard`. Provide a stable `step-id` or HTML
`id`, a label, and either authored controls or a `schema` property. The wizard
manages visibility and focuses the heading when this step becomes active.

```html
<ki-wizard label="Set up a workspace">
  <ki-wizard-step step-id="workspace" label="Workspace" description="Give your workspace a name.">
    <ki-input name="workspace" label="Name" value="Studio" required></ki-input>
  </ki-wizard-step>
  <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
</ki-wizard>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-wizard-step`: the default, only the tokens ki-wizard-step needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `active` (boolean, default true): Visibility managed by the owning wizard.
- `choose-label` (string, default 'Choose'): Placeholder for a schema choice menu.
- `description` (string | undefined): Supporting text below the heading.
- `integer-label` (string, default 'Enter a whole number.'): Error shown when a schema integer contains a fraction.
- `label` (string, required): Step label and region heading.
- `max-length-label` (string, default 'Enter no more than {limit} characters.'): Error for a schema answer longer than the {limit} character maximum.
- `min-length-label` (string, default 'Enter at least {limit} characters.'): Error for a schema answer shorter than the {limit} character minimum.
- `step-id` (string | undefined): Stable identifier used by ki-wizard.current. An HTML id is also accepted.

## JavaScript properties

- `schema` (KiFormSchema): Optional schema to use in place of authored fields.

## Slots

- (default): Authored fields in this step.

## Parts

None.

## Events

None.

## Methods

- `focusStep(invalid)` (Promise<void>): Move focus to the heading or the first invalid field of the visible step.
- `getFormData()` (Promise<FormData>): Get the step's current native form entries.
- `validate()` (Promise<boolean>): Check the step and remember its first invalid field.

## CSS custom properties

- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-title-2`: semantic dimension for typography line height title 2. Default: `var(--ki-font-line-height-title-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-title-2`: semantic dimension for typography size title 2. Default: `var(--ki-font-size-title-2)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
- `--ki-wizard-step-gap`: Space between step fields. Default: `var(--ki-layout-spacing-3xl)`.
