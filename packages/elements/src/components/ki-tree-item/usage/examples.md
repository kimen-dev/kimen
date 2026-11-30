## Links that work before registration

Use one direct `a[href]` in the default slot for static pages, search engines and agents that read the initial HTML. Put `href`, `target`, `rel`, `download` and any `aria-current` marker on the anchor. The host `href` form creates a link after registration.

```html
<ki-tree label="Documentation" selection="none">
  <ki-tree-item>
    <a href="/guides">Guides</a>
    <ki-tree-item><a href="/guides/setup">Setup</a></ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

The tree manages the anchor’s tab stop. Arrow keys still move focus and expand or collapse branches. Enter follows the destination, and Space selects or checks the row when selection is enabled. The containing tree item exposes branch and selection state.

When a row is disabled, the registered tree marks the authored link as disabled and blocks activation. Without JavaScript, the anchor works like any link.

# Tree item examples

Place each item directly in a `ki-tree` or another `ki-tree-item`. Put the
label text before the child items. A disabled item stays in the tree's
arrow-key sequence and cannot be activated.

```html
<ki-tree label="Project files">
  <ki-tree-item expanded>
    src
    <ki-tree-item selected>ki-dialog.ts</ki-tree-item>
    <ki-tree-item disabled>Archived code</ki-tree-item>
  </ki-tree-item>
</ki-tree>
```

Import the decorative glyph before the tree mounts if you set `icon-name`.

```js
import '@kimen/elements/icons/file-code';
```

```html
<ki-tree label="Project files">
  <ki-tree-item icon-name="file-code">ki-dialog.ts</ki-tree-item>
</ki-tree>
```
