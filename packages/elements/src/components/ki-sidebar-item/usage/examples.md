
## Links that work before registration

Use one direct `a[href]` in the default slot for static pages, search engines and agents that read the initial HTML. Put `href`, `target`, `rel`, `download` and any `aria-current` marker on the anchor. The host `href` form creates a link after registration. The host `current` applies to the generated link.

Authored links follow Safari’s keyboard navigation settings on macOS. The host `href` form sets `tabIndex=0` on the generated links.

```html
<style>
  .sr-only {
    position: absolute;
    inline-size: var(--ki-typography-visually-hidden-size);
    block-size: var(--ki-typography-visually-hidden-size);
    clip-path: inset(50%);
    overflow: hidden;
    white-space: nowrap;
  }
</style>
<ki-sidebar label="Workspace">
  <ki-sidebar-item icon-name="inbox" count="3">
    <a href="/inbox" aria-current="page">Inbox<span class="sr-only">, 3 new</span></a>
  </ki-sidebar-item>
</ki-sidebar>
```

Write the count text inside the anchor so it becomes part of the link’s accessible name. The `count` prop paints the badge, and the visually hidden text supplies the full count. The rail tooltip also includes the authored count text.
# Sidebar item example

Load `@kimen/elements/icons/inbox` to use the named icon.

```html
<ki-sidebar label="Main" collapsed>
  <ki-sidebar-item href="/inbox" icon-name="inbox" count="12" current>Inbox</ki-sidebar-item>
</ki-sidebar>
```
