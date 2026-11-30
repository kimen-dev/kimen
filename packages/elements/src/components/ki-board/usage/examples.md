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
