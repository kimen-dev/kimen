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
<ki-mobile-nav label="Main">
  <ki-mobile-nav-item icon-name="house">
    <a href="/home" aria-current="page">Home</a>
  </ki-mobile-nav-item>
  <ki-mobile-nav-item icon-name="search"><a href="/search">Search</a></ki-mobile-nav-item>
  <ki-mobile-nav-item icon-name="inbox" count="3">
    <a href="/inbox">Inbox<span class="sr-only">, 3 new</span></a>
  </ki-mobile-nav-item>
</ki-mobile-nav>
```

Register the icons used in the bar. Write the count text inside the anchor so it becomes part of the link’s accessible name. The `count` prop paints the badge, and the visually hidden text supplies the full count.

# Using ki-mobile-nav-item

Use a short label, a registered icon and a destination URL for each native
link inside `ki-mobile-nav`.

```html
<ki-mobile-nav-item href="/" icon-name="house" current>Home</ki-mobile-nav-item>
<ki-mobile-nav-item href="/inbox" icon-name="inbox" count="125" count-label="{count} unread">
  Inbox
</ki-mobile-nav-item>
```

Mark the active destination with `current`. The second link shows `99+` in the
badge and is announced as “Inbox, 125 unread”. A zero count hides the badge.
