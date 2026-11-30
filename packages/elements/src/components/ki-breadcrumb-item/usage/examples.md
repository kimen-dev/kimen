## Links that work before registration

Use one direct `a[href]` in the default slot for static pages, search engines and agents that read the initial HTML. Put `href`, `target`, `rel`, `download` and any `aria-current` marker on the anchor. The host `href` form creates a link after registration. The host `current` applies to the generated link.

Authored links follow Safari’s keyboard navigation settings on macOS. The host `href` form sets `tabIndex=0` on the generated links.

```html
<ki-breadcrumb label="Settings path">
  <ki-breadcrumb-item><a href="/workspace">Workspace</a></ki-breadcrumb-item>
  <ki-breadcrumb-item current>Settings</ki-breadcrumb-item>
</ki-breadcrumb>
```

Leave the final level as plain text to present it as the current page. A final level containing an anchor keeps its authored destination. When overflow contains native anchors, the popup retains link semantics and supports arrow keys, Home, End and Escape.

Place each item directly inside a breadcrumb. Use the item's text for its
label and add `href` to link to an ancestor page. A level without
`href` provides context as text. Put the current page last.

```html
<ki-breadcrumb label="Settings path">
  <ki-breadcrumb-item href="/workspace">Workspace</ki-breadcrumb-item>
  <ki-breadcrumb-item>Administration</ki-breadcrumb-item>
  <ki-breadcrumb-item current>Settings</ki-breadcrumb-item>
</ki-breadcrumb>
```
