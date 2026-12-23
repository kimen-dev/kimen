# ki-board

> Displays work items in lanes and requests ordered card moves.

## When to use

Track items through stages of a workflow.

## When not to use

Use a data table for records with many fields or a stepper for a single sequence.

## Examples

# ki-board examples

Track work as cards move through stages.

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
  <ki-board-column column-id="done" label="Done"></ki-board-column>
</ki-board>
```

Give the board a short accessible label. Supply ordered columns and cards as children or set the JavaScript `columns` and `cards` properties. Give each column and card a stable application ID.

Focus the card's move handle and press Space or Enter to pick it up. Use the horizontal arrows to choose a lane and the vertical arrows to choose a position. Press Space or Enter to request the move, or Escape to cancel. You can also drag from the handle or open the card's Move to menu. A polite announcement describes the action.

Handle `ki-card-move` and update the underlying data after accepting the request. The details are `{ id, from, to, index }`. The index is zero-based in the destination after excluding the moving card. Work-in-progress limits are advisory.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-board`: the default, only the tokens ki-board needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `cancel-label` (string, default 'Move cancelled: {card}'): Localized cancellation announcement.
- `destination-label` (string, default '{column}, position {position}'): Localized destination announcement.
- `label` (string, required, default 'Board'): Accessible name of the board.
- `pickup-label` (string, default 'Picked up {card}'): Localized pickup announcement.
- `request-label` (string, default 'Move requested: {card} to {column}, position {position}'): Localized move request announcement.

## JavaScript properties

- `cards` (KiBoardCardData[]): Card data in insertion order. Use stable IDs within the board.
- `columns` (KiBoardColumnData[]): Lane data. Takes precedence over slotted columns when supplied.

## Slots

- (default): Direct ki-board-column children with direct ki-board-card children.

## Parts

- `lanes`: Scrollable lane layout.
- `status`: Polite move announcements.

## Events

- `ki-card-move` (CustomEvent<KiBoardMoveDetail>): Requests a zero-based insertion after excluding the moving card. Update data or markup to confirm.

## Methods

None.

## CSS custom properties

- `--ki-board-lane-gap`: Space between lanes. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-board-lane-min-inline`: Minimum lane width. Default: `var(--ki-size-surface-compact-list)`.
- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
