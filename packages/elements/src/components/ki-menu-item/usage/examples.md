# Menu item

Give each item a value and a visible label. Use `type="checkbox"` for independent toggles or `type="radio"` for exclusive choices. Set `disabled` to keep an unavailable action discoverable by keyboard.

```html
<button id="actions" type="button">Actions</button>
<ki-menu anchor="actions">
  <ki-menu-item value="pin" type="checkbox" checked>Pin to sidebar</ki-menu-item>
</ki-menu>
```

## React to one item

An enabled item dispatches `ki-activate` with `{ value }` when someone chooses it by pointer or keyboard, just before the menu's `ki-select`. It bubbles and is composed, so `data-hx-trigger="ki-activate"` (or `hx-trigger`) or Alpine's `@ki-activate` binds the item directly.

```html
<ki-button id="row-actions" type="button">Actions</ki-button>
<ki-menu anchor="row-actions" label="Row actions">
  <ki-menu-item value="delete" data-hx-get="/resources/42/delete" data-hx-trigger="ki-activate">Delete…</ki-menu-item>
</ki-menu>
```
