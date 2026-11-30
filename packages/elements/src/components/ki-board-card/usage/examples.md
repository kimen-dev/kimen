# ki-board-card examples

Show a movable work item in a board lane.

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

Give the card a stable `card-id` and a visible `heading` or title in the default slot. Use the `labels` and `assignee` slots for supporting details. The drag handle and move menu offer the same placement options.
