# ki-split-panel

> Displays two panes separated by a user-resizable handle.

## When to use

let a reader balance a list and detail view or an editor and preview.

## When not to use

render fixed columns or the main navigation of an application.

## Examples

# Using ki-split-panel

Name the separator for the pane it controls. The arrow keys resize it. Shift increases the step, Home and End reach the configured limits, and Enter toggles the start pane. To persist the layout, save `event.detail.position` and `event.detail.collapsed` from `ki-resize` in your app. Give a vertical split a block size so its panes can scroll independently.

```html
<ki-split-panel position="40" min="25" max="75" handle-label="Resize ticket list" style="block-size: 7rem">
  <section slot="start" aria-label="Tickets">Search index is stale</section>
  <section slot="end" aria-label="Ticket details">The search cache is refreshing.</section>
</ki-split-panel>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-split-panel`: the default, only the tokens ki-split-panel needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `collapsed` (boolean, default false): Hides the start pane while retaining its expanded position.
- `handle-label` (string, default 'Resize panels'): Accessible name of the separator. Use the start pane's name where possible.
- `max` (number, default 80): Largest expanded start-pane percentage.
- `min` (number, default 20): Smallest expanded start-pane percentage.
- `orientation` ("horizontal" | "vertical", default 'horizontal'): Horizontal arranges the panes side by side. Vertical stacks them.
- `position` (number, default 40): Expanded start-pane size as a percentage of the space available to the panes.

## Slots

- (default): Two unnamed elements in start then end order, or only the start pane when the end is named.
- `end`: Explicit end pane content.
- `start`: Explicit start pane content.

## Parts

- `end`: The end pane.
- `grip`: The decorative resize grip.
- `separator`: The focusable resize and collapse handle.
- `start`: The start pane, controlled by the separator.

## Events

- `ki-resize` (CustomEvent<KiSplitPanelResizeDetail>): User-committed resize or collapse. Persist position and collapsed in the application.

## Methods

None.

## CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-divider-thickness`: 1px thickness of the divider rule. Default: `var(--ki-size-border-hairline)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-split-panel-divider-color`: Separator rule. Default: `var(--ki-outline-control)`.
- `--ki-split-panel-grip-active-color`: Active grip surface. Default: `var(--ki-text-high-em)`.
- `--ki-split-panel-grip-border`: Grip boundary. Default: `var(--ki-outline-control)`.
- `--ki-split-panel-grip-color`: Grip surface. Default: `var(--ki-surface-s3)`.
- `--ki-split-panel-grip-length`: Grip length. Default: `var(--ki-layout-spacing-10xl)`.
- `--ki-split-panel-grip-radius`: Grip corner. Default: `var(--ki-switch-thumb-radius)`.
- `--ki-split-panel-grip-width`: Grip thickness. Default: `var(--ki-layout-spacing-sm)`.
- `--ki-split-panel-separator-size`: Separator target size. Default: `var(--ki-layout-spacing-7xl)`.
