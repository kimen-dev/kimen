# ki-breadcrumb

> A path of ancestor links ending at the current page, with optional overflow.

## When to use

show the current page in a deeper hierarchy using direct ki-breadcrumb-item children ordered from root to current.

## When not to use

switch between peer routes, toggle peer panels, or display progress through a form.

## Examples

## Show the path to the current page

```html
<ki-breadcrumb label="Project path">
  <ki-breadcrumb-item href="/workspace">Workspace</ki-breadcrumb-item>
  <ki-breadcrumb-item href="/workspace/projects">Projects</ki-breadcrumb-item>
  <ki-breadcrumb-item current>Settings</ki-breadcrumb-item>
</ki-breadcrumb>
```

## Collapse middle levels

```html
<ki-breadcrumb label="Release path" max-items="4">
  <ki-breadcrumb-item href="/workspace">Workspace</ki-breadcrumb-item>
  <ki-breadcrumb-item href="/projects">Projects</ki-breadcrumb-item>
  <ki-breadcrumb-item href="/projects/kimen">Kimen</ki-breadcrumb-item>
  <ki-breadcrumb-item href="/projects/kimen/packages">Packages</ki-breadcrumb-item>
  <ki-breadcrumb-item href="/projects/kimen/releases">Releases</ki-breadcrumb-item>
  <ki-breadcrumb-item current>v2.4.0</ki-breadcrumb-item>
</ki-breadcrumb>
```

In this example the overflow has three levels. The trail shows Workspace,
the overflow button, Releases, and v2.4.0.

## Render a guarded breadcrumb

Put breadcrumb items in the default slot and supply plain-text item labels.
The surface's URL policy applies to each destination. Native links have no
custom action binding.

```json
{
  "version": 1,
  "root": {
    "component": "ki-breadcrumb",
    "props": { "label": "Project path" },
    "slots": {
      "": [
        {
          "component": "ki-breadcrumb-item",
          "props": { "href": "/workspace" },
          "slots": { "": ["Workspace"] }
        },
        {
          "component": "ki-breadcrumb-item",
          "props": { "current": true },
          "slots": { "": ["Settings"] }
        }
      ]
    }
  }
}
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-breadcrumb`: the default, only the tokens ki-breadcrumb needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string, default 'Breadcrumb'): Accessible name of the navigation landmark.
- `max-items` (number | undefined): Optional overflow threshold. Above it, keep the first and last two levels visible. Positive values are rounded down and clamped to four. Omit this prop, or pass a non-positive or non-finite value, to show the full trail.
- `more-label` (string, default 'Show {n} more levels'): Localizable name of the overflow control. Use {n} for the hidden level count.

## JavaScript properties

None.

## Slots

- (default): Direct ki-breadcrumb-item children in hierarchy order.

## Parts

- `current`: The current page label.
- `label`: The label of an ancestor with no destination.
- `link`: A visible native ancestor link.
- `list`: The ordered list of visible levels.
- `list-item`: A list entry for a level or the overflow control.
- `menu`: The anchored menu of collapsed levels.
- `menu-item`: A destination or unavailable level in the overflow menu.
- `more-button`: The overflow menu button.
- `navigation`: The named navigation landmark.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-breadcrumb-bg`: Transparent backing for ancestor text and the overflow trigger. Default: `var(--ki-surface-transparent)`.
- `--ki-breadcrumb-current-bg`: Transparent backing for the current level. Default: `var(--ki-surface-transparent)`.
- `--ki-breadcrumb-current-fg`: Emphasized foreground of the current level. Default: `var(--ki-text-high-em)`.
- `--ki-breadcrumb-fg`: Medium-emphasis ink for ancestors and the overflow trigger, strengthened in more-contrast mode. Default: `var(--ki-text-supporting)`.
- `--ki-breadcrumb-gap`: Gap between breadcrumb rows, levels and their chevrons. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-breadcrumb-glyph-size`: Size of the ellipsis glyph. Default: `var(--ki-glyph-size-sm)`.
- `--ki-breadcrumb-hover-bg`: Backing for the active overflow trigger and highlighted overflow links. Default: onmars `var(--ki-surface-s2)`, material3 `var(--ki-surface-s3)`.
- `--ki-breadcrumb-hover-fg`: Foreground for the active overflow trigger and highlighted overflow links. Default: `var(--ki-text-high-em)`.
- `--ki-breadcrumb-menu-backdrop-filter`: Complete backdrop filter of the overflow menu, none by default. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-breadcrumb-menu-bg`: Surface behind the overflow menu entries. Default: onmars `var(--ki-menu-bg)`, material3 `var(--ki-surface-s2)`.
- `--ki-breadcrumb-menu-bg-image`: Optional image layered over the overflow menu surface. Default: `var(--ki-surface-image-none)`.
- `--ki-breadcrumb-menu-fg`: Text of overflow menu entries. Default: `var(--ki-text-high-em)`.
- `--ki-breadcrumb-menu-max-block-size`: Maximum block size of the scrollable overflow menu. Default: `var(--ki-layout-spacing-25xl)`.
- `--ki-breadcrumb-menu-padding`: Inset around the overflow menu entries. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-breadcrumb-menu-radius`: Outer radius of the overflow menu. Default: onmars `var(--ki-menu-radius)`, material3 `var(--ki-corner-inline)`.
- `--ki-breadcrumb-menu-shadow`: Elevation of the overflow menu above the page. Default: onmars `var(--ki-menu-shadow)`, material3 `var(--ki-elevation-e2)`.
- `--ki-breadcrumb-padding-block`: Block inset of a level label. Default: `var(--ki-layout-spacing-xxs)`.
- `--ki-breadcrumb-padding-inline`: Inline inset of a level label. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-breadcrumb-radius`: Radius of the overflow trigger and level focus outlines. Default: `var(--ki-corner-inline)`.
- `--ki-breadcrumb-separator`: Foreground of the decorative breadcrumb chevron. Default: onmars `var(--ki-text-low-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-breadcrumb-separator-size`: Edge length of the decorative chevron before rotation. Default: `var(--ki-layout-spacing-sm)`.
- `--ki-breadcrumb-separator-stroke`: Stroke width of the decorative chevron. Default: `var(--ki-typography-underline-thickness-hover)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-corner-inline`: Small radius for an outline around inline content. Default: `var(--ki-radius-xxs)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-elevation-none`: Flat surfaces carry no resting shadow. Default: `0 0 #0000`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-menu-border`: Popup edge and the filter divider. Default: `var(--ki-outline-low-em)`.
- `--ki-menu-border-width`: Thickness of menu border and dividers. Default: `var(--ki-menu-layout-edge-width)`.
- `--ki-menu-item-radius`: Action row corner radius. Default: `var(--ki-menu-layout-row-radius)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-underline-offset`: Gap between text and its underline. Default: `var(--ki-size-text-decoration-offset)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
