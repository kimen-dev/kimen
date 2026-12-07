# ki-mobile-nav-item

> An icon and visible label for one mobile navigation destination. For static pages, put one native a[href] in the default slot. It works before registration and owns its link attributes, current state and name. The host href and current only apply to the generated link.

## When to use

Place directly in ki-mobile-nav. Register a decorative icon and supply a short visible text label. Leave the catalog click action unset for native navigation.

## When not to use

For a command on the current page, use a button. For inline navigation outside a bottom bar, use ki-link.

## Examples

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

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-mobile-nav-item`: the default, only the tokens ki-mobile-nav-item needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `count` (number | undefined): Optional count of new items. Only finite counts of at least one are shown. The painted count is abbreviated above 99.
- `count-label` (string, default '{count} new'): Localized suffix for the link name. Use {count} for the full rounded count.
- `current` (boolean, default false): Marks this link as the current page.
- `href` (string | undefined, required, URL): Destination URL. Relative paths and fragments use native anchor resolution.
- `icon-name` (string, required): Registered icon name. The visible destination text supplies the link name.

## Slots

- (default): The native destination or its visible label.

## Parts

- `indicator`: The icon holder and optional current destination pill.
- `label`: The always-visible destination label.
- `link`: The native anchor and focus target.

## Events

None.

## Methods

None.

## Other CSS custom properties

- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-action-inset`: Distance to subtract from the outward focus offset to keep the theme’s inset ring. Default: onmars `var(--ki-space-zero)`, material3 `var(--ki-space-xs)`.
- `--ki-focus-action-shadow`: Glow added to the focus ring of an onmars action. Default: onmars `var(--ki-focus-primary)`, material3 `var(--ki-elevation-none)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-mobile-nav-border-width`: Bar border width. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-mobile-nav-font-family`: Typeface for the bar and its destination labels. Default: `var(--ki-typography-family-body)`.
- `--ki-mobile-nav-indicator-bg`: Fill behind the current destination icon. Default: onmars `var(--ki-surface-transparent)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-mobile-nav-indicator-block-size`: Current icon pill height. Default: onmars `var(--ki-space-5xl)`, material3 `var(--ki-navigation-bar-indicator-block-size)`.
- `--ki-mobile-nav-indicator-fg`: Ink of the current destination icon. Default: onmars `var(--ki-mobile-nav-item-current-fg)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-mobile-nav-indicator-inline-size`: Current icon pill width. Default: `var(--ki-navigation-bar-indicator-inline-size)`.
- `--ki-mobile-nav-indicator-outline-width`: Outline width of the current icon indicator. Default: onmars `var(--ki-space-zero)`, material3 `var(--ki-mobile-nav-border-width)`.
- `--ki-mobile-nav-indicator-radius`: Corner radius of the current icon indicator. Default: onmars `var(--ki-space-zero)`, material3 `var(--ki-radius-round)`.
- `--ki-mobile-nav-item-current-bg`: Current destination background. Default: onmars `var(--ki-sidebar-item-current-bg)`, material3 `var(--ki-surface-transparent)`.
- `--ki-mobile-nav-item-current-fg`: Current destination ink. Default: onmars `var(--ki-sidebar-item-current-fg)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-mobile-nav-item-density-adjustment`: Whether destinations respond to regional control density. Default: onmars `var(--ki-scale-unit)`, material3 `var(--ki-scale-zero)`.
- `--ki-mobile-nav-item-fg`: Foreground ink of an inactive destination on the fixed or floating bar. Default: `var(--ki-text-supporting)`.
- `--ki-mobile-nav-item-font-size`: Destination label font size. Default: onmars `var(--ki-typography-size-body-2)`, material3 `var(--ki-typography-size-caption-1)`.
- `--ki-mobile-nav-item-font-weight`: Destination label font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-mobile-nav-item-gap`: Gap between the glyph and its label. Default: `var(--ki-navigation-bar-destination-gap)`.
- `--ki-mobile-nav-item-icon-size`: Destination glyph size. Default: onmars `var(--ki-space-5xl)`, material3 `var(--ki-glyph-size-md)`.
- `--ki-mobile-nav-item-line-height`: Destination label line height. Default: `var(--ki-typography-line-height-caption-1)`.
- `--ki-mobile-nav-item-margin-block`: Inset above and below a destination. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-space-zero)`.
- `--ki-mobile-nav-item-margin-inline`: Inset beside a destination. Default: onmars `var(--ki-space-xxs)`, material3 `var(--ki-space-zero)`.
- `--ki-mobile-nav-item-motion-duration`: Duration of destination colour transitions. Default: onmars `var(--ki-motion-duration-fast)`, material3 `var(--ki-motion-duration-instant)`.
- `--ki-mobile-nav-item-padding-block`: Vertical padding inside the destination. Default: onmars `var(--ki-space-zero)`, material3 `var(--ki-mobile-nav-item-gap)`.
- `--ki-mobile-nav-item-radius`: Destination corner radius. Default: onmars `var(--ki-radius-component-lg)`, material3 `var(--ki-sidebar-item-radius)`.
- `--ki-mobile-nav-item-target-min`: Minimum block and inline link target size. Default: onmars `var(--ki-space-14xl)`, material3 `var(--ki-navigation-bar-destination-target)`.
- `--ki-mobile-nav-item-touch-target`: Minimum link size on touch or coarse pointers. Default: onmars `var(--ki-size-target-touch)`, material3 `var(--ki-mobile-nav-item-target-min)`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-transform-action-feedback`: Pressed transform for an onmars standalone action. Default: onmars `var(--ki-transform-action-press)`, material3 `var(--ki-transform-none)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | active | `--ki-mobile-nav-item-active-bg` | onmars `var(--ki-sidebar-item-hover-bg)`, material3 `var(--ki-surface-transparent)` | Pressed destination background. |
| — | — | focus | `--ki-mobile-nav-item-focus-radius` | onmars `var(--ki-mobile-nav-item-radius)`, material3 `var(--ki-corner-control)` | Corner radius of the keyboard focus indication. |
| — | — | hover | `--ki-mobile-nav-item-hover-bg` | onmars `var(--ki-sidebar-item-hover-bg)`, material3 `var(--ki-surface-transparent)` | Hovered destination background. |
| — | — | hover | `--ki-mobile-nav-item-hover-fg` | onmars `var(--ki-sidebar-item-hover-fg)`, material3 `var(--ki-mobile-nav-item-fg)` | Hovered or pressed destination ink. |
