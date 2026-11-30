## Links that work before registration

Use one direct `a[href]` in the default slot for static pages, search engines and agents that read the initial HTML. Put `href`, `target`, `rel`, `download` and any `aria-current` marker on the anchor. The host `href` form creates a link after registration. The host `current` applies to the generated link.

```html
<ki-mobile-nav label="Main">
  <ki-mobile-nav-item icon-name="house">
    <a href="/home" aria-current="page">Home</a>
  </ki-mobile-nav-item>
  <ki-mobile-nav-item icon-name="search"><a href="/search">Search</a></ki-mobile-nav-item>
  <ki-mobile-nav-item icon-name="inbox"><a href="/inbox">Inbox</a></ki-mobile-nav-item>
</ki-mobile-nav>
```

Register the icons used in the bar. The count badge remains visible, and the anchor supplies its accessible name. Include any count the link should announce in its text or accessible label.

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
