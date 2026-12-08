# ki-workflow

> An inspectable workflow graph with step status, connections, and a list view.

## When to use

Show a branching workflow. Supply nodes and edges, or direct step children.

## When not to use

Use ki-stepper for a linear process or a static list for simple status.

## Examples

# Using ki-workflow

Supply stable step IDs. The `x` and `y` properties locate steps in canvas coordinates. Their array order determines reading order and the endpoints for Home and End. Wait for the element to be registered before setting its JavaScript properties.

```html
<ki-workflow label="Ticket triage" editable></ki-workflow>
<script type="module">
  await customElements.whenDefined('ki-workflow')
  const workflow = document.querySelector('ki-workflow')
  workflow.nodes = [
    { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 0 },
    { id: 'route', type: 'Agent', title: 'Choose queue', x: 192, y: 0 },
  ]
  workflow.edges = [{ from: 'ticket', to: 'route' }]

  workflow.addEventListener('ki-change', ({ detail }) => {
    // Apply the application's authorization and graph rules before accepting.
    workflow.nodes = detail.nodes
    workflow.edges = detail.edges
  })
</script>
```

Omit `nodes` to use direct `ki-workflow-node` children. A text heading in a child needs a `step-id` or native HTML `id`. Guarded specs supply `step-id` and `heading` as props and serialize connections in the `edges` string.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-workflow`: the default, only the tokens ki-workflow needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `actions-label` (string, default 'Workflow actions'): Menu trigger label.
- `active-label` (string, default 'Active'): Label qualifying an active connection in the list.
- `add-label` (string, default 'Add step'): Step creation action.
- `canvas-label` (string, default 'Show canvas'): Switch-to-canvas control label.
- `connect-label` (string, default 'Connect to'): Label of the menu group for adding connections.
- `connections-label` (string, default 'Connections'): Prefix for outgoing connections in the list.
- `delete-connection-label` (string, default 'Delete connection'): Connection deletion action.
- `delete-step-label` (string, default 'Delete step'): Step deletion action.
- `disconnect-label` (string, default 'Remove connection to'): Label of the menu group for removing connections.
- `done-label` (string, default 'Done'): Status label for a completed step.
- `edges` (string, default []): Directed links by step ID. In HTML and guarded specs use a JSON array.
- `edit-controls-label` (string, default 'Edit workflow'): Accessible name of the editing controls.
- `editable` (boolean, default false): Enables edit proposals for use by a host application.
- `empty-label` (string, default 'No steps'): Text shown when the workflow has no steps.
- `failed-label` (string, default 'Failed'): Status label for a failed step.
- `fit-label` (string, default 'Fit to view'): Fit control label.
- `label` (string, required, default 'Workflow'): Stable accessible name of the workflow.
- `list-label` (string, default 'Show list'): Switch-to-list control label.
- `list-view` (boolean, default false): Shows the ordered list.
- `move-down-label` (string, default 'Move down'): Move-down action.
- `move-label` (string, default 'Move step'): Label of the menu group for moving a step.
- `move-left-label` (string, default 'Move left'): Move-left action.
- `move-right-label` (string, default 'Move right'): Move-right action.
- `move-up-label` (string, default 'Move up'): Move-up action.
- `new-step-label` (string, default 'New step {number}'): Title of a proposed new step. Replaces {number} with its sequence number.
- `new-step-type` (string, default 'Action'): Type caption of a proposed new step.
- `running-label` (string, default 'Running'): Status label for a running step.
- `selected` (string, default ''): ID of the selected step. Changes when a step is opened.
- `updated-label` (string, default 'Workflow updated: {action}'): Polite edit confirmation. Replaces {action} with the localized action name.
- `view-controls-label` (string, default 'Workflow view'): Accessible name of the view controls.
- `waiting-label` (string, default 'Waiting'): Status label for a waiting step.
- `zoom-in-label` (string, default 'Zoom in'): Zoom-in control label.
- `zoom-label` (string, default 'Zoom {percent}%'): Polite zoom announcement. Replaces {percent} with the current percent.
- `zoom-out-label` (string, default 'Zoom out'): Zoom-out control label.

## JavaScript properties

- `nodes` (readonly KiWorkflowNodeData[]): Steps in reading order. Omit to use direct ki-workflow-node children.

## Slots

- (default): Direct ki-workflow-node declarations in reading order.
- `action`: An optional host-owned action, such as Run.

## Parts

- `canvas`: The named viewport.
- `connection`: A visible edge path.
- `connection-label`: A visible edge label.
- `edit-controls`: Add, actions, and delete controls.
- `input-port`: The rendered step input port.
- `list`: The ordered workflow steps in list view.
- `output-port`: The rendered step output port.
- `step`: The focusable group wrapping a card.
- `step-card`: The surface of each rendered step card.
- `step-heading`: The rendered step title.
- `step-status`: The rendered step status.
- `step-type`: The rendered step category.
- `view-controls`: Zoom and list controls.

## Events

- `ki-change` (CustomEvent<KiWorkflowChangeDetail>): Reports proposed graph data. Apply nodes and edges to confirm the edit.
- `ki-node-activate` (CustomEvent<{ id: string }>): Reports a step opened from the canvas or list.

## Methods

None.

## CSS custom properties

- `--ki-badge-sm-font-size`: dimension used by the badge component for sm font size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-badge-sm-padding-inline`: Inline padding at size sm (8px). Default: `var(--ki-space-md)`.
- `--ki-badge-sm-radius`: Radius at size sm (8px). Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-padding-inline`: Border-inclusive inline inset at sm (8px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-md)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-elevation-e2`: Elevation e2 shadow for raised controls and cards. Default: onmars `0 1px 2px 0 light-dark(rgba(24,22,19,0.05),rgba(0,0,0,0.4)),0 4px 10px 0 light-dark(rgba(24,22,19,0.06),transparent),0 3px 8px 0 light-dark(transparent,rgba(0,0,0,0.35))`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 2px 6px 2px rgba(0,0,0,0.15)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-list-item-hover-bg`: Background of an unselected hovered interactive list row. Default: `var(--ki-surface-s2)`.
- `--ki-list-item-hover-fg`: Text and indicator on an unselected hovered interactive list row. Default: `var(--ki-text-high-em)`.
- `--ki-motion-duration-activity-rotation`: Period of an indeterminate activity rotation. Default: `var(--ki-duration-activity-rotation)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-control`: Outline for empty controls such as fields, checkboxes, radios and switches. Keep at least 3:1 against supported surfaces (s0–s2). Default: onmars `light-dark(#86827b,#7f7c77)`, material3 `light-dark(#79747e,#938f99)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-toolbar-gap`: Gap between toolbar actions. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-layout-spacing-xs)`.
- `--ki-toolbar-padding`: Toolbar surface padding. Default: onmars `var(--ki-space-md)`, material3 `var(--ki-layout-spacing-md)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
- `--ki-workflow-canvas-bg`: Canvas surface. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-surface-base)`.
- `--ki-workflow-canvas-border`: Canvas hairline. Default: onmars `var(--ki-card-outlined-border)`, material3 `var(--ki-card-border-color)`.
- `--ki-workflow-canvas-radius`: Canvas corner. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-card-radius)`.
- `--ki-workflow-controls-radius`: Control tray corner. Default: `var(--ki-toolbar-radius)`.
- `--ki-workflow-controls-surface`: Control tray surface. Default: `var(--ki-toolbar-bg)`.
- `--ki-workflow-edge-active-color`: Active and selected edge stroke. Default: `var(--ki-text-primary-high-em)`.
- `--ki-workflow-edge-color`: Idle edge stroke. Default: `var(--ki-outline-control)`.
- `--ki-workflow-edge-done-color`: Completed edge stroke. Default: `var(--ki-text-med-em)`.
- `--ki-workflow-edge-label-bg`: Edge label surface. Default: `var(--ki-card-bg)`.
- `--ki-workflow-edge-label-fg`: Edge label ink. Default: `var(--ki-text-high-em)`.
- `--ki-workflow-edge-selected-width`: Selected edge stroke width. Default: `var(--ki-size-border-medium)`.
- `--ki-workflow-edge-width`: Edge stroke width. Default: `var(--ki-size-border-thin)`.
- `--ki-workflow-grid-color`: Canvas grid dots. Default: `var(--ki-outline-med-em)`.
- `--ki-workflow-grid-dot`: Grid dot radius. Default: `var(--ki-size-border-hairline)`.
- `--ki-workflow-grid-gap`: Grid pitch. Default: `var(--ki-space-3xl)`.
- `--ki-workflow-list-step-radius`: Corner of a step in the accessible list. Default: `var(--ki-radius-component-sm)`.
- `--ki-workflow-node-radius`: Step corner. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-card-radius)`.
- `--ki-workflow-node-selected-bg`: Selected step surface. Default: `var(--ki-list-item-selected-bg)`.
- `--ki-workflow-node-selected-fg`: Selected step ink. Default: `var(--ki-list-item-selected-fg)`.
