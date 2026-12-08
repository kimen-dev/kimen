# ki-tour

> A non-modal tour of features anchored to controls on the page.

## When to use

Introduce a short sequence of features in place.

## When not to use

Required decisions or help people need on every visit.

## Examples

# Using ki-tour

Give each target an ID in the same document or shadow root. Supply direct `ki-tour-step` children or set the `steps` property in JavaScript. Set `open` from a button when the user is ready. Set `current` to a zero-based index to start at a particular step.

When `open` is present in the initial markup, the tour briefly waits for the first available target and keeps focus where it is. If the wait expires, the tour ends with reason `unavailable`.

A named non-modal dialog highlights its target, and Back and Next move to available steps. Skip, Finish and Escape end the tour and return focus to the active target when possible. A tour can run inside an open modal when the tour and its target are both inside it. A tour mounted outside the active modal waits until it closes. Listen to `ki-step-change` for navigation and `ki-tour-end` to record the outcome.

```html
<ki-button id="new-run" type="button" size="sm">New run</ki-button>
<ki-button id="import-data" type="button" size="sm" variant="outline">Import data</ki-button>
<ki-button id="share-data" type="button" size="sm" variant="outline">Share</ki-button>
<ki-button id="start-tour" type="button" size="sm">Start tour</ki-button>
<ki-tour id="run-tour" current="1">
  <ki-tour-step for="new-run" heading="Start a run">Create a new run.</ki-tour-step>
  <ki-tour-step for="import-data" heading="Bring your own data">Import a CSV or connect a database.</ki-tour-step>
  <ki-tour-step for="share-data" heading="Share what you learned">Invite your workspace to view the run.</ki-tour-step>
</ki-tour>
<script type="module">
  const tour = document.getElementById('run-tour');
  document.getElementById('start-tour').addEventListener('click', () => {
    tour.open = true;
  });
</script>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-tour`: the default, only the tokens ki-tour needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `back-label` (string, default 'Back'): Label for the previous-step action.
- `current` (number, default 0): Current zero-based index in the authored steps.
- `finish-label` (string, default 'Finish'): Label for the final-step action.
- `indicator-label` (string, default 'Tour progress'): Accessible name of the progress graphic.
- `next-label` (string, default 'Next'): Label for the next-step action.
- `open` (boolean, default false): Whether the tour is active. Opening with no available target ends it.
- `progress-label` (string, default 'Step {step} of {total}'): Visible step count. The component replaces {step} and {total}.
- `skip-label` (string, default 'Skip tour'): Accessible name of the skip button.
- `value` (string, default ''): ID selected by the last navigation, or the reason the tour last ended.

## JavaScript properties

- `steps` (readonly KiTourEntry[]): Application-provided steps. Omit to use direct ki-tour-step children.

## Slots

- (default): ki-tour-step declarations when the steps property is omitted.

## Parts

- `actions`: Navigation and completion actions.
- `arrow`: Pointer toward the active target.
- `body`: Instructions for the current step.
- `heading`: Heading of the current step.
- `panel`: Non-modal step popover.
- `progress`: Step indicator and progress label.
- `spotlight`: Focus ring drawn around the active target.

## Events

- `ki-step-change` (CustomEvent<KiTourStepChangeDetail>): Reports a successful user navigation to another target.
- `ki-tour-end` (CustomEvent<KiTourEndDetail>): Reports completion, dismissal, or loss of the targets. Can fire without a gesture.

## Methods

None.

## CSS custom properties

- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-popover-arrow-size`: Side length of an anchored surface pointer before rotation. Default: `var(--ki-anchored-surface-arrow-size)`.
- `--ki-popover-border`: Popover outline colour. Default: `var(--ki-outline-low-em)`.
- `--ki-popover-border-width`: Outline thickness for a small anchored surface. Default: `var(--ki-anchored-surface-border-width)`.
- `--ki-popover-gap`: Space between a floating surface and its trigger. Default: `var(--ki-anchored-surface-gap)`.
- `--ki-popover-radius`: Corner radius for a small anchored surface. Default: `var(--ki-anchored-surface-radius)`.
- `--ki-popover-shadow`: Popover elevation. Default: `var(--ki-elevation-e3)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-tour-panel-bg`: Step panel fill. Default: `var(--ki-popover-bg)`.
- `--ki-tour-panel-fg`: Step panel text. Default: `var(--ki-popover-fg)`.
- `--ki-tour-panel-width`: Step panel width. Default: `var(--ki-popover-max-width)`.
- `--ki-tour-spotlight-ring`: Ring around the current target. Default: `var(--ki-focus-ring-color)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-title-1`: semantic dimension for typography size title 1. Default: `var(--ki-font-size-title-1)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
