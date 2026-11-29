# Chip group examples

## Recipients

Link the group's `focus-target` to the entry field. On Enter, the app
uses the entered name to add a removable chip and clears the field. Removing
the final chip returns focus to the field.

```html
<ki-chip-group label="Recipients" type="input" focus-target="recipient">
  <ki-chip value="ana" removable>Ana García</ki-chip>
  <ki-chip value="luis" removable>Luis</ki-chip>
</ki-chip-group>
<ki-input id="recipient" label="Add recipient"></ki-input>
```

## Sort by

Use `reorderable` for lists where order matters, such as sort criteria,
priorities or steps. Leave it off for recipients and tags. Drag the pill to
a gap, press one grip and then another, or press Alt+Left/Right on a focused
chip. Listen for `ki-reorder` to update the summary from the new chip order.

```html
<ki-chip-group label="Sort by" type="input" reorderable>
  <ki-chip value="priority">Priority</ki-chip>
  <ki-chip value="due">Due date</ki-chip>
  <ki-chip value="owner">Owner</ki-chip>
</ki-chip-group>
<p>Sorted by Priority, then Due date, then Owner.</p>
```
