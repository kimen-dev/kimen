# ki-plan

> An ordered plan with step progress, polite updates and proposal actions.

## When to use

Show planned and active assistant work and optionally ask for approval.

## When not to use

Expose private reasoning, a single tool call, or navigation through a wizard.

## Examples

# Using ki-plan

Show ordered assistant work and optionally request approval before it runs.

Pass a new `steps` array when progress changes, or update individual `ki-plan-step` children. Running steps are announced politely. A proposal with valid steps emits `ki-plan-approve`, `ki-plan-edit` or `ki-plan-reject`. Bind guarded actions by event. The application owns the plan state.

```html
<ki-plan heading="Report" state="running"><ki-plan-step state="done">Read the runs</ki-plan-step><ki-plan-step state="running" detail="Grouping by service">Chart failures</ki-plan-step><ki-plan-step>Write the summary</ki-plan-step></ki-plan>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-plan`: the default, only the tokens ki-plan needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `approval-label` (string, default 'Needs approval'): Text shown when the plan needs approval.
- `approve-label` (string, default 'Approve {plan}'): Approve control. {plan} is replaced with the plan name when present.
- `count-label` (string, default '{done} of {total} done'): Visible progress summary. {done} and {total} represent step counts.
- `edit-label` (string, default 'Edit {plan}'): Edit control. {plan} is replaced with the plan name when present.
- `heading` (string, default 'Plan'): Visible and accessible plan name.
- `progress-label` (string, default 'Plan progress'): Name of the progress indicator.
- `reject-label` (string, default 'Reject {plan}'): Reject control. {plan} is replaced with the plan name when present.
- `running-label` (string, default 'Running: {step} ({number}/{total})'): Live update pattern. {step}, {number} and {total} identify the active step.
- `state` ("done" | "proposed" | "running", default 'running'): Proposed plans show the decision controls.
- `steps` (string | undefined): JSON array of ordered steps for HTML and declarative surfaces.
- `updates-label` (string, default 'Plan updates'): Accessible name of the live status.

## JavaScript properties

- `steps` (readonly KiPlanStepData[]): Steps to render in order. When omitted, supply ki-plan-step children.

## Slots

- (default): Ordered ki-plan-step children. The steps property takes precedence.

## Parts

- `actions`: Proposal controls.
- `card`: The plan enclosure.
- `status`: Polite announcement of running steps.
- `steps`: Ordered list of planned work.

## Events

- `ki-plan-approve` (CustomEvent<{ heading: string }>): Requests approval of the named plan.
- `ki-plan-edit` (CustomEvent<{ heading: string }>): Requests changes to the named plan.
- `ki-plan-reject` (CustomEvent<{ heading: string }>): Requests rejection of the named plan.

## Methods

None.

## CSS custom properties

- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-plan-bg`: Plan surface. Default: `var(--ki-card-bg)`.
- `--ki-plan-border`: Plan outline. Default: `var(--ki-card-border-color)`.
- `--ki-plan-fg`: Plan ink. Default: `var(--ki-text-high-em)`.
- `--ki-plan-radius`: Plan corner. Default: `var(--ki-card-radius)`.
- `--ki-spacing-action-gap`: Gap between distinct actions in a horizontal group. Default: `var(--ki-space-md)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-spacing-standard-inset`: Standard content inset. Default: `var(--ki-space-xl)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
