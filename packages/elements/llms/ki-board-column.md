# ki-board-column

> A named workflow lane with a count and optional work-in-progress limit.

## When to use

Group direct ki-board-card children under a workflow stage.

## When not to use

For an independent panel outside a ki-board.

## Examples

# ki-board-column examples

Group board cards under a named stage.

```html
<ki-board label="Sprint">
  <ki-board-column column-id="todo" label="To do" addable>
    <ki-board-card card-id="plan" heading="Plan the release">
      <ki-badge slot="labels" size="xs">Docs</ki-badge>
      <ki-avatar slot="assignee" size="xxs" label="Ana García" initials="AG"></ki-avatar>
    </ki-board-card>
  </ki-board-column>
  <ki-board-column column-id="doing" label="Doing" wip-limit="1">
    <ki-board-card card-id="build" heading="Build the release"></ki-board-card>
    <ki-board-card card-id="check" heading="Check the packages"></ki-board-card>
  </ki-board-column>
  <ki-board-column column-id="done" label="Done" count-label="{count} completed tasks" singular-count-label="{count} completed task"></ki-board-column>
</ki-board>
```

Place the column directly in a `ki-board`. Its heading and card count identify the stage. Set `wip-limit` to show capacity. Set `addable` to request creation through `ki-card-add` with the column ID.

The built-in labels use “1 card” for a count of one. Use `singular-count-label`, `singular-limit-label`, and `singular-over-limit-label` to localize that count. Existing custom count templates also apply to one card when the corresponding singular template is omitted. Use `{count}` and, for limit labels, `{limit}` in either form.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-board-column`: the default, only the tokens ki-board-column needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `add-label` (string, default 'Add to {column}'): Localized add action.
- `addable` (boolean, default false): Show the add action.
- `column-id` (string | undefined, required): Stable application ID. In HTML, the host id also works.
- `count-label` (string, default '{count} cards'): Localized count.
- `label` (string, required, default ''): Workflow stage name.
- `limit-label` (string, default '{count} cards, limit {limit}'): Localized count with a limit.
- `over-limit-label` (string, default '{count} cards, limit {limit}, over limit'): Localized count above the limit.
- `singular-count-label` (string | undefined): Text for one card without a limit. Use {count}. Falls back to the existing wording when omitted.
- `singular-limit-label` (string | undefined): Text for one card at or below the limit. Use {count} and {limit}. Falls back to the existing wording when omitted.
- `singular-over-limit-label` (string | undefined): Text for one card above the limit. Use {count} and {limit}. Falls back to the existing wording when omitted.
- `wip-limit` (number | undefined, minimum 0): Advisory work-in-progress limit.

## JavaScript properties

None.

## Slots

- (default): Direct ki-board-card children, in insertion order.

## Parts

- `count`: Count and limit.
- `heading`: Workflow stage name.
- `lane`: Named lane surface.

## Events

- `ki-card-add` (CustomEvent<{ column: string }>): Requests a new card in this column.

## Methods

None.

## CSS custom properties

- `--ki-board-column-bg`: Lane surface. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-card-filled-bg)`.
- `--ki-board-column-border`: Lane edge. Default: `var(--ki-outline-low-em)`.
- `--ki-board-column-count-fg`: Lane count text. Default: `var(--ki-text-supporting)`.
- `--ki-board-column-fg`: Lane text. Default: onmars `var(--ki-card-fg)`, material3 `var(--ki-card-filled-fg)`.
- `--ki-board-column-min-block`: Minimum lane height. Default: `var(--ki-space-18xl)`.
- `--ki-board-column-padding`: Lane inset. Default: onmars `var(--ki-card-padding-block)`, material3 `var(--ki-space-md)`.
- `--ki-board-column-radius`: Lane corner. Default: `var(--ki-radius-component-xl)`.
- `--ki-board-drop-color`: Move destination marker. Default: `var(--ki-focus-ring-color)`.
- `--ki-board-lane-gap`: Space between lanes. Default: `var(--ki-card-gap)`.
- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
