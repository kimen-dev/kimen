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
- `icon-name` (string, default 'square-dashed'): Registered Kimen icon name for the step type.
- `running-label` (string, default 'Running'): Default text for status running.
- `selected` (boolean, default false): Marks this step as selected.
- `status` ("done" | "failed" | "running" | "waiting" | undefined): Live execution status.
- `status-text` (string | undefined): Custom status text, optionally including timing or other detail.
- `step-id` (string, required, default ''): Stable ID within the owning workflow. Connect edges to this ID.
- `type` (string, default ''): A short step category, such as Trigger or Agent.
- `waiting-label` (string, default 'Waiting'): Default text for status waiting.
- `x` (number | undefined): Horizontal position in canvas coordinates.
- `y` (number | undefined): Vertical position in canvas coordinates.

## JavaScript properties

None.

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

- `--ki-badge-danger-bg`: Danger badge fill. The translucent tint adapts to the scheme and mixes with the surface beneath it. Default: onmars `var(--ki-surface-danger-tint)`, material3 `var(--ki-surface-danger-base-em)`.
- `--ki-badge-danger-fg`: color used by the badge component for danger foreground. Default: `var(--ki-text-danger-high-em)`.
- `--ki-badge-sm-padding-inline`: Inline padding at size sm (8px). Default: `var(--ki-space-md)`.
- `--ki-badge-sm-radius`: Radius at size sm (8px). Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-badge-success-bg`: Success badge fill. The translucent tint adapts to the scheme and mixes with the surface beneath it. Default: onmars `var(--ki-surface-success-tint)`, material3 `var(--ki-surface-success-base-em)`.
- `--ki-badge-success-fg`: color used by the badge component for success foreground. Default: `var(--ki-text-success-high-em)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-icon-size`: Icon size at size xs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-layout-spacing-5xl`: The 5xl spacing step for a stack or grid gap. Default: `var(--ki-space-5xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-outline-strong`: semantic color for outline strong. Default: onmars `light-dark(var(--ki-color-black-48),var(--ki-color-white-48))`, material3 `light-dark(#79747e,#938f99)`.
- `--ki-status-radius`: Corner radius of the dot. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-surface-s2`: semantic color for surface s2. Default: onmars `light-dark(var(--ki-color-gray-100),var(--ki-color-dark-800))`, material3 `light-dark(#f3edf7,#211f26)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
- `--ki-workflow-node-bg`: Step surface. Default: `var(--ki-card-bg)`.
- `--ki-workflow-node-border`: Step outline. Default: onmars `var(--ki-card-outlined-border)`, material3 `var(--ki-outline-med-em)`.
- `--ki-workflow-node-fg`: Step text. Default: `var(--ki-text-high-em)`.
- `--ki-workflow-node-icon-radius`: Corner of the step icon surface. Default: `var(--ki-radius-component-xs)`.
- `--ki-workflow-node-port-color`: Port ring ink. Default: `var(--ki-outline-control)`.
- `--ki-workflow-node-port-ring`: Port ring width. Default: `var(--ki-status-ring-width)`.
- `--ki-workflow-node-port-size`: Port diameter. Default: `var(--ki-space-lg)`.
- `--ki-workflow-node-radius`: Step corner. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-card-radius)`.
- `--ki-workflow-node-selected-bg`: Selected step surface. Default: `var(--ki-list-item-selected-bg)`.
- `--ki-workflow-node-selected-fg`: Selected step ink. Default: `var(--ki-list-item-selected-fg)`.
- `--ki-workflow-node-selected-marker-width`: Selection marker width. Default: `var(--ki-size-border-medium)`.
- `--ki-workflow-node-size-unit`: Step width unit. Default: `var(--ki-button-md-height)`.
