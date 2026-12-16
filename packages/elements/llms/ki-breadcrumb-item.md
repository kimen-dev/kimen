# ki-breadcrumb-item

> One declarative level in a breadcrumb path. Place one native a[href] in the default slot to link before registration. That anchor owns its destination, link attributes and aria-current. The host href and current apply to the text-label mode after registration.

## When to use

declare a direct child of ki-breadcrumb in hierarchy order. Use short labels and a native anchor in each ancestor for static navigation.

## When not to use

render a standalone link or display an interactive control inside the label.

## Examples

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

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-breadcrumb-item`: the default, only the tokens ki-breadcrumb-item needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `current` (boolean, default false): Explicitly marks the final level as current. The owning breadcrumb treats its final level as current by position, including when this marker is omitted.
- `href` (string | undefined, URL): Native destination for an ancestor level. Leaves the label as text when omitted. The final text-label level is presented as the current page.

## JavaScript properties

None.

## Slots

- (default): A native destination or a text label for the breadcrumb.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-breadcrumb-bg`: Transparent backing for ancestor text and the overflow trigger. Default: `var(--ki-surface-transparent)`.
- `--ki-breadcrumb-current-bg`: Transparent backing for the current level. Default: `var(--ki-surface-transparent)`.
- `--ki-breadcrumb-current-fg`: Emphasized foreground of the current level. Default: `var(--ki-text-high-em)`.
- `--ki-breadcrumb-fg`: Medium-emphasis ink for ancestors and the overflow trigger, strengthened in more-contrast mode. Default: `var(--ki-text-supporting)`.
- `--ki-breadcrumb-hover-fg`: Foreground for the active overflow trigger and highlighted overflow links. Default: `var(--ki-text-high-em)`.
- `--ki-breadcrumb-padding-block`: Block inset of a level label. Default: `var(--ki-layout-spacing-xxs)`.
- `--ki-breadcrumb-padding-inline`: Inline inset of a level label. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-breadcrumb-radius`: Radius of the overflow trigger and level focus outlines. Default: `var(--ki-corner-inline)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-underline-offset`: Gap between text and its underline. Default: `var(--ki-size-text-decoration-offset)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
