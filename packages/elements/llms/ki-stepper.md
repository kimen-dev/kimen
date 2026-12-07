# ki-stepper

> An ordered, responsive view of progress through named steps.

## When to use

Show the current place in onboarding, checkout or a wizard.
Provide a label and direct ki-step children in task order.

## When not to use

A percentage or indeterminate task, a carousel position,
or navigation among peer views. The task owner updates step states.

## Examples

# Stepper examples

## Setup wizard

```html
<ki-stepper label="Setup progress">
  <ki-step state="done" href="/setup/account">Account</ki-step>
  <ki-step state="done">Workspace</ki-step>
  <ki-step state="current">Invite team</ki-step>
  <ki-step>Review</ki-step>
</ki-stepper>
```

At under 22rem of available inline size, the horizontal stepper shows
**Step 3 of 4**. Activate the summary to open the ordered list and return
to the Account step.

## Vertical setup guide

```html
<ki-stepper label="Publish a surface" orientation="vertical">
  <ki-step state="done">Connect the repository</ki-step>
  <ki-step state="current">Choose a theme</ki-step>
  <ki-step state="error" description="Check the repository permissions.">Run checks</ki-step>
  <ki-step description="Publish when the checks pass.">Publish</ki-step>
</ki-stepper>
```

## Localized status and summary

```html
<ki-stepper
  label="Avance de la configuración"
  done-label="Completado"
  current-label="Actual"
  upcoming-label="Sin empezar"
  error-label="Error"
  summary-label="Paso {current} de {total}"
  count-label="Pasos ({total})"
>
  <ki-step state="done">Cuenta</ki-step>
  <ki-step state="current">Equipo</ki-step>
  <ki-step>Revisión</ki-step>
</ki-stepper>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-stepper`: the default, only the tokens ki-stepper needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `count-label` (string | undefined, default 'Steps ({total})'): Compact disclosure text without a current step. Include {total}.
- `current-label` (string | undefined, default 'Current'): Localized text for the current step.
- `done-label` (string | undefined, default 'Completed'): Localized text for a completed step.
- `error-label` (string | undefined, default 'Error'): Localized text for a step that has an error.
- `label` (string, required): Accessible name of the list. Use a localized description of the task.
- `orientation` ("horizontal" | "vertical", default 'horizontal'): Use vertical for a stacked list. Horizontal layout compacts below 22rem.
- `summary-label` (string | undefined, default 'Step {current} of {total}'): Compact disclosure text. Place {current} and {total} in the local order.
- `upcoming-label` (string | undefined, default 'Not started'): Localized text for an upcoming step.

## Slots

- (default): Direct ki-step children in task order. The stepper assigns each child to its row automatically.

## Parts

- `connector`: The decorative line leading to the next step.
- `description`: Optional supporting text below the label.
- `list`: The ordered list.
- `marker`: The decorative step number or state glyph.
- `step`: A list item in the sequence.
- `summary`: The compact disclosure button.
- `title`: The label, rendered as a link when a completed step has a destination.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-corner-activity-mark`: Round corners for rings and typing dots. Default: `var(--ki-radius-round)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-action-shadow`: Glow added to the focus ring of an onmars action. Default: onmars `var(--ki-focus-primary)`, material3 `var(--ki-elevation-none)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-7xl`: The 7xl spacing step for a stack or grid gap. Default: `var(--ki-space-7xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-sm`: The sm spacing step for a stack or grid gap. Default: `var(--ki-space-sm)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-transform-action-feedback`: Pressed transform for an onmars standalone action. Default: onmars `var(--ki-transform-action-press)`, material3 `var(--ki-transform-none)`.
- `--ki-step-description-bg`: Backing of a step description. Default: `var(--ki-surface-transparent)`.
- `--ki-step-description-fg`: Ink of a step description. Default: `var(--ki-text-supporting)`.
- `--ki-stepper-connector`: Decorative connector from a step that is still incomplete. Default: `var(--ki-outline-low-em)`.
- `--ki-stepper-connector-done`: Decorative connector from a completed step. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-stepper-current-bg`: Fill of the current step marker. Default: `var(--ki-surface-transparent)`.
- `--ki-stepper-current-border`: Outline of the current step marker. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-stepper-current-fg`: Number ink on the current step marker. Default: `var(--ki-text-primary-high-em)`.
- `--ki-stepper-done-bg`: Fill of a completed step marker. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-stepper-done-fg`: Glyph ink on the completed step marker. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-stepper-dot-size`: Diameter of the step marker. Default: `var(--ki-layout-spacing-7xl)`.
- `--ki-stepper-error-bg`: Fill of the step error marker. Default: `var(--ki-surface-transparent)`.
- `--ki-stepper-error-border`: Outline of the step error marker. Default: `var(--ki-text-danger-high-em)`.
- `--ki-stepper-error-fg`: Glyph ink of the step error marker. Default: `var(--ki-text-danger-high-em)`.
- `--ki-stepper-glyph-size`: Size of the marker and disclosure glyphs. Default: `var(--ki-layout-spacing-2xl)`.
- `--ki-stepper-label-bg`: Default backing of a step label. Default: `var(--ki-surface-transparent)`.
- `--ki-stepper-label-fg`: Default ink of a step label. Default: `var(--ki-text-high-em)`.
- `--ki-stepper-stroke`: Width of the marker outline and connector. Default: `var(--ki-activity-size-stroke)`.
- `--ki-stepper-summary-bg`: Backing of the compact disclosure. Default: `var(--ki-surface-transparent)`.
- `--ki-stepper-summary-fg`: Ink of the compact disclosure. Default: `var(--ki-text-high-em)`.
- `--ki-stepper-summary-font-size`: Text size of the narrow stepper disclosure. Default: onmars `var(--ki-button-xs-font-size)`, material3 `var(--ki-layout-keyword-inherit)`.
- `--ki-stepper-summary-font-weight`: Text weight of the narrow stepper disclosure. Default: onmars `var(--ki-typography-weight-body-medium)`, material3 `var(--ki-typography-weight-body-semibold)`.
- `--ki-stepper-summary-height`: Base height of the narrow stepper disclosure. Default: onmars `var(--ki-button-xs-height)`, material3 `var(--ki-space-zero)`.
- `--ki-stepper-summary-hover-bg`: Hover fill of the narrow stepper disclosure. Default: onmars `var(--ki-button-secondary-neutral-hover-bg)`, material3 `var(--ki-stepper-summary-bg)`.
- `--ki-stepper-summary-padding-inline`: Inline padding of the narrow stepper disclosure. Default: onmars `var(--ki-button-xs-padding-inline)`, material3 `var(--ki-space-zero)`.
- `--ki-stepper-summary-radius`: Corner of the narrow stepper disclosure. Default: onmars `var(--ki-button-xs-radius)`, material3 `var(--ki-space-zero)`.
- `--ki-stepper-upcoming-bg`: Fill of an upcoming step marker. Default: `var(--ki-surface-transparent)`.
- `--ki-stepper-upcoming-border`: Outline of an upcoming step marker. Default: `var(--ki-outline-control)`.
- `--ki-stepper-upcoming-fg`: Number and label ink of an upcoming step. Default: `var(--ki-text-supporting)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
