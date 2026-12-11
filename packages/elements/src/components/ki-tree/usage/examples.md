# Tree examples

Give the tree a label and put the item text before any nested items. Set
`expanded` to show a branch's children and `selected` to mark the initial
selection. The tree defaults to single selection.

```html
<ki-tree label="Project files">
  <ki-tree-item expanded>
    src
    <ki-tree-item selected>ki-dialog.ts</ki-tree-item>
    <ki-tree-item>ki-menu.ts</ki-tree-item>
  </ki-tree-item>
  <ki-tree-item>README.md</ki-tree-item>
</ki-tree>
```

Set `selection="multiple"` to show checkboxes. The Reports branch starts
mixed because Summary is the only checked child. Toggling Reports also
updates its enabled descendants. The `ki-selection-change` event reports
the committed selection in `detail.selectedItems`, including fully checked
branches.

```html
<ki-tree label="Export files" selection="multiple">
  <ki-tree-item expanded>
    Reports
    <ki-tree-item selected>Summary</ki-tree-item>
    <ki-tree-item>Appendix</ki-tree-item>
    <ki-tree-item disabled>Draft</ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

Use `selection="none"` with `href` to build a navigation tree.

```html
<ki-tree label="Documentation" selection="none">
  <ki-tree-item expanded>
    Guides
    <ki-tree-item href="./quick-start/">Quick start</ki-tree-item>
    <ki-tree-item href="./theming/">Theming</ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

A lazy branch emits `ki-load` the first time it opens. Append its child
items to `event.detail.item` to replace the spinner. Set `item.lazy = false`
to finish the wait if there are no children.

```html
<ki-tree label="Project files">
  <ki-tree-item lazy loading-label="Loading tokens">tokens</ki-tree-item>
</ki-tree>
```

```js
document.querySelector('ki-tree')?.addEventListener('ki-load', ({ detail: { item } }) => {
  const child = document.createElement('ki-tree-item');
  child.textContent = 'palette.tokens.json';
  item.append(child);
});
```

Set `reorderable` to let people reorder items. They drag a row to a new place, or focus a row and press Alt with the arrow keys: Up and Down move it among its siblings, the arrow toward the parent moves it out after the parent, and the arrow toward the children moves it into the previous sibling's children, last. Plain arrows, type-ahead and selection keep working.

```html
<ki-tree label="Chapters" reorderable>
  <ki-tree-item>Introduction</ki-tree-item>
  <ki-tree-item>Setup</ki-tree-item>
  <ki-tree-item expanded>
    Reference
    <ki-tree-item>Components</ki-tree-item>
    <ki-tree-item>Tokens</ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

The tree only requests a move. It never rearranges its items, so your markup or data stays the source of truth, as in `ki-board`. The cancelable `ki-move` event carries `{ item, from, to }`. Each position is `{ parent, index }`: `parent` is a `ki-tree-item`, or `null` for the tree itself, and `index` is zero-based among that parent's items. `to.index` counts after the item is taken out. Apply the move to confirm it, or call `preventDefault()` to refuse it. The tree announces both outcomes, and gives focus back to a moved row.

```js
const tree = document.querySelector('ki-tree[reorderable]');
tree?.addEventListener('ki-move', ({ detail: { item, to } }) => {
  const parent = to.parent ?? tree;
  const siblings = [...parent.children].filter(
    (child) => child !== item && child.localName === 'ki-tree-item',
  );
  parent.insertBefore(item, siblings[to.index] ?? null);
});
```

Moves may cross levels. A row can land before or after any other row, or inside a branch that already has items. A row never lands inside itself or its own items. Touch drags scroll the page, so on a touch screen people reorder with assistive technology or a keyboard. Set `pickup-label`, `destination-label`, `request-label` and `cancel-label` to localize the announcements. They use `{item}`, `{parent}` and `{position}`.
