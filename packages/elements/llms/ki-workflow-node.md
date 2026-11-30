# ki-workflow-node

> A step card showing its type, title, status and connection ports.

## When to use

Declare a step directly inside ki-workflow. Set step-id and heading.

## When not to use

Use ki-step for a linear process or ki-card for general content.

## Examples

# Using ki-workflow-node

Place direct step declarations in reading order. Give every step a stable ID and use the same IDs in the connections.

```html
<ki-workflow label="Ticket triage" edges='[{"from":"ticket","to":"route"}]'>
  <ki-workflow-node step-id="ticket" type="Trigger" x="0" y="0" status="done">
    New ticket
  </ki-workflow-node>
  <ki-workflow-node step-id="route" type="Agent" x="184" y="0"
    heading="Choose queue" status="running"></ki-workflow-node>
</ki-workflow>
```

Supply `heading` in a guarded UI spec. Localize status labels on `ki-workflow` for all embedded steps, or supply `status-text` for an individual step.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-workflow-node`: the default, only the tokens ki-workflow-node needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `done-label` (string, default 'Done'): Default text for status done.
- `failed-label` (string, default 'Failed'): Default text for status failed.
- `heading` (string, required, default ''): Step title. HTML authors can alternatively supply plain text in the default slot.
- `icon` (string, default 'square'): Registered Kimen icon name for the step type.
- `running-label` (string, default 'Running'): Default text for status running.
- `selected` (boolean, default false): Applies the selected step tint.
- `status` ("done" | "failed" | "running" | "waiting" | undefined): Live execution status.
- `status-text` (string | undefined): Custom status text, optionally including timing or other detail.
- `step-id` (string, required, default ''): Stable ID within the owning workflow. Connect edges to this ID.
- `type` (string, default ''): A short step category, such as Trigger or Agent.
- `waiting-label` (string, default 'Waiting'): Default text for status waiting.
- `x` (number | undefined): Horizontal position in canvas coordinates.
- `y` (number | undefined): Vertical position in canvas coordinates.

## Slots

- (default): Plain text heading when the heading prop is absent.

## Parts

- `card`: The step surface.
- `heading`: The step title.
- `input-port`: The incoming port.
- `output-port`: The outgoing port.
- `status`: The step status.
- `type`: The step type.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-layout-spacing-5xl`: The 5xl spacing step for a stack or grid gap. Default: `var(--ki-space-5xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-status-radius`: Corner radius of the dot. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-surface-s2`: semantic color for surface s2. Default: onmars `light-dark(var(--ki-color-gray-100),var(--ki-color-dark-800))`, material3 `light-dark(#f3edf7,#211f26)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-text-primary-high-em`: semantic color for text primary high em. Default: onmars `light-dark(#ad411c,#dd9781)`, material3 `light-dark(#4f378b,#eaddff)`.
- `--ki-text-success-high-em`: semantic color for text success high em. Default: `light-dark(var(--ki-color-success-700),var(--ki-color-success-300))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-letter-spacing-spaced-out`: Expanded letter spacing for overlines (0.02em). Default: `var(--ki-font-letter-spacing-spaced-out)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
- `--ki-workflow-node-bg`: Step surface. Default: `var(--ki-card-bg)`.
- `--ki-workflow-node-border`: Step outline. Default: `var(--ki-outline-med-em)`.
- `--ki-workflow-node-fg`: Step text. Default: `var(--ki-text-high-em)`.
- `--ki-workflow-node-port-color`: Port ring ink. Default: `var(--ki-outline-control)`.
- `--ki-workflow-node-port-ring`: Port ring width. Default: `var(--ki-status-ring-width)`.
- `--ki-workflow-node-port-size`: Port diameter. Default: `var(--ki-button-md-radius)`.
- `--ki-workflow-node-radius`: Step corner. Default: `var(--ki-button-md-radius)`.
- `--ki-workflow-node-selected-bg`: Selected step surface. Default: `var(--ki-list-item-selected-bg)`.
- `--ki-workflow-node-selected-fg`: Selected step ink. Default: `var(--ki-list-item-selected-fg)`.
- `--ki-workflow-node-size-unit`: Step width unit. Default: `var(--ki-button-md-height)`.
