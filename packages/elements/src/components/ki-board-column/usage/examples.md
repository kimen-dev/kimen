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
