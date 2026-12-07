# ki-plan-step

> One named step in a plan, with an explicit execution status and optional detail.

## When to use

Compose the children of ki-plan as authored HTML.

## When not to use

Show a workflow navigation destination or the step of a form wizard.

## Examples

# Using ki-plan-step

Expose the state and optional detail of a step in an assistant plan.

Use as a direct child of `ki-plan`. Supply the step text as a property or through the default slot. The status has a text equivalent for assistive technology.

```html
<ki-plan heading="Report"><ki-plan-step state="running" detail="Reading the daily runs">Read the files</ki-plan-step></ki-plan>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-plan-step`: the default, only the tokens ki-plan-step needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `detail` (string | undefined): Secondary step information.
- `done-label` (string, default 'Done'): Localized completed status.
- `failed-label` (string, default 'Failed'): Localized failed status.
- `pending-label` (string, default 'To do'): Localized pending status.
- `running-label` (string, default 'Running'): Localized active status.
- `skipped-label` (string, default 'Skipped'): Localized skipped status.
- `state` ("done" | "failed" | "pending" | "running" | "skipped" | "todo", default 'pending'): Step execution state. Todo is an alias of pending.
- `text` (string | undefined, required): Step text. Authored HTML may also provide it in the default slot.

## Slots

- (default): Step text, used when the text property is empty.

## Parts

- `detail`: The optional secondary text.
- `status`: Assistive text naming the step state.
- `step`: The step row.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-button-md-icon-size`: dimension used by the button component for md icon size. Default: `var(--ki-space-4xl)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-plan-step-danger-fg`: Failed mark ink. Default: `var(--ki-text-danger-high-em)`.
- `--ki-plan-step-detail-fg`: Step detail ink. Default: `var(--ki-text-med-em)`.
- `--ki-plan-step-detail-font-size`: Size of the step detail. Default: onmars `var(--ki-typography-size-body-1)`, material3 `initial`.
- `--ki-plan-step-pending-border`: Pending mark outline. Default: `var(--ki-outline-control)`.
- `--ki-plan-step-success-fg`: Completed mark ink. Default: `var(--ki-text-success-high-em)`.
- `--ki-progress-linear-radius`: dimension used by the progress component for linear radius. Default: `var(--ki-radius-round)`.
- `--ki-spacing-action-gap`: Gap between distinct actions in a horizontal group. Default: `var(--ki-space-md)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
