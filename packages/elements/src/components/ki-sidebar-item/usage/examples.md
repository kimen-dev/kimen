
## Links that work before registration

Use one direct `a[href]` in the default slot for static pages, search engines and agents that read the initial HTML. Put `href`, `target`, `rel`, `download` and any `aria-current` marker on the anchor. The host `href` form creates a link after registration. The host `current` applies to the generated link.

```html
<ki-sidebar label="Workspace">
  <ki-sidebar-item icon-name="house">
    <a href="/workspace" aria-current="page">Workspace</a>
  </ki-sidebar-item>
</ki-sidebar>
```

The leading icon, count badge and rail tooltip remain available. The anchor supplies its accessible name. To include an unread count in that name, include the count in the anchor text or its accessible label.
# Sidebar item example

Load `@kimen/elements/icons/inbox` to use the named icon.

```html
<ki-sidebar label="Main" collapsed>
  <ki-sidebar-item href="/inbox" icon-name="inbox" count="12" current>Inbox</ki-sidebar-item>
</ki-sidebar>
```
