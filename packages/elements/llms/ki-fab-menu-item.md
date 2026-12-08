# ki-fab-menu-item

> A labeled command or native link within a floating action menu.

## When to use

as a direct child of ki-fab-menu, with a short, visible action label.

## When not to use

for a standalone action, a form control, or a container of interactive content.
For static pages, search engines and agents, put a direct `<a href="/events/new">New event</a>`
in the label slot. It is a native link before registration. Inside the
registered menu it receives menuitem semantics and arrow-key focus.

## Examples

# Floating action menu item examples

Place commands and links directly inside a menu and supply visible labels.

```html
<ki-fab-menu label="Create">
  <ki-fab-menu-item value="message">New message</ki-fab-menu-item>
  <ki-fab-menu-item href="/events/new">New event</ki-fab-menu-item>
</ki-fab-menu>
```

The command reports `message` through the parent menu's `ki-select` event.
The link reports `New event` and follows its native destination.

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Put one direct anchor in the default slot. Its URL takes precedence over the item’s `href`, which links after registration. Before registration it is an ordinary link. Inside the registered menu, the component sets the anchor’s role to `menuitem` and its `tabindex` to `-1`. Open the menu with Enter or an arrow key, move with the arrows, activate with Enter or Space, and use Escape to return to the trigger.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-fab-menu label="Create">
  <ki-fab-menu-item><a href="/messages/new">New message</a></ki-fab-menu-item>
  <ki-fab-menu-item><a href="/events/new">New event</a></ki-fab-menu-item>
</ki-fab-menu>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-fab-menu-item`: the default, only the tokens ki-fab-menu-item needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `href` (string | undefined, URL): A nonempty destination renders a native link after registration. A direct author anchor takes precedence and keeps its own attributes.
- `icon-name` (string | undefined): Registered Lucide glyph. Import the desired icon before rendering.
- `value` (string | undefined): Stable selection identifier. When omitted, the menu reports the trimmed visible label.
- `variant` ("primary" | "secondary" | "surface", default 'secondary'): Color variant of this action. The default uses the theme's menu action palette.

## JavaScript properties

None.

## Slots

- (default): The visible action label or a direct native anchor.

## Parts

- `control`: The native action button or link.
- `icon`: The decorative glyph next to the label.

## Events

- `ki-select` (CustomEvent<KiFabMenuSelectDetail>): Local command selection for a direct action binding. Links use native navigation.

## Methods

None.

## Other CSS custom properties

- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-fab-coarse-min-size`: Minimum FAB and action target with a coarse pointer. Default: `var(--ki-layout-floating-action-md)`.
- `--ki-fab-forced-colors-border-width`: Boundary width for the FAB in forced colors. Default: `var(--ki-typography-visually-hidden-size)`.
- `--ki-fab-menu-item-backdrop-filter`: Complete optional filter behind the action. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-fab-menu-item-bg`: Resting fill of the default action. Default: onmars `var(--ki-surface-special-secondary-alpha-base)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-fab-menu-item-bg-image`: Optional image painted above the action fill. Default: `var(--ki-surface-image-none)`.
- `--ki-fab-menu-item-border-color`: Color of the action edge, drawn at border-width. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-fab-menu-item-border-width`: Width of the action edge. A tonal action draws none; onmars v2 edges its surface actions with a hairline. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-fab-menu-item-content-gap`: Space between the action glyph and label. Default: `var(--ki-layout-spacing-md)`.
- `--ki-fab-menu-item-fg`: Label and icon ink on the action surface. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-on-primary-light)`.
- `--ki-fab-menu-item-font-family`: Typeface for action labels. Default: `var(--ki-typography-family-body)`.
- `--ki-fab-menu-item-font-size`: Text size for action labels. Default: onmars `var(--ki-typography-size-body-1)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-fab-menu-item-font-weight`: Text weight of an action label. Default: onmars `var(--ki-button-font-weight)`, material3 `var(--ki-typography-weight-body-medium)`.
- `--ki-fab-menu-item-height`: Minimum block size and inline target of an action. Default: onmars `var(--ki-space-12xl)`, material3 `var(--ki-layout-floating-action-md)`.
- `--ki-fab-menu-item-icon-size`: Size of the glyph preceding an action label. Default: onmars `var(--ki-space-4xl)`, material3 `var(--ki-glyph-size-md)`.
- `--ki-fab-menu-item-line-height`: Line height of an action label. Default: onmars `var(--ki-typography-line-height-body-1)`, material3 `var(--ki-typography-line-height-body-2)`.
- `--ki-fab-menu-item-padding-block`: Block padding for a wrapping action label. Default: onmars `var(--ki-space-xs)`, material3 `var(--ki-layout-spacing-md)`.
- `--ki-fab-menu-item-padding-end`: Inline-end padding of an action. Default: `var(--ki-layout-spacing-3xl)`.
- `--ki-fab-menu-item-padding-start`: Inline-start padding of an action. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-fab-menu-item-primary-bg`: Fill of a primary action. Default: `var(--ki-fab-primary-bg)`.
- `--ki-fab-menu-item-primary-fg`: Ink of a primary action. Default: `var(--ki-fab-primary-fg)`.
- `--ki-fab-menu-item-radius`: Corner radius of an action. Default: onmars `var(--ki-radius-component-md)`, material3 `var(--ki-control-compact-pill-radius)`.
- `--ki-fab-menu-item-shadow`: Elevation of a resting action. Default: `var(--ki-elevation-e2)`.
- `--ki-fab-menu-item-surface-bg`: Fill of a surface action. Default: `var(--ki-fab-surface-bg)`.
- `--ki-fab-menu-item-surface-fg`: Ink of a surface action. Default: `var(--ki-fab-surface-fg)`.
- `--ki-fab-state-easing`: Easing for hover and press transitions. Default: onmars `var(--ki-motion-easing-standard)`, material3 `var(--ki-motion-easing-out)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | hover | `--ki-fab-menu-item-hover-shadow` | onmars `var(--ki-elevation-e2)`, material3 `var(--ki-elevation-e3)` | Elevation of a hovered action. |
| primary | — | active | `--ki-fab-menu-item-primary-active-bg` | `var(--ki-fab-menu-item-primary-bg)` | Fill when pressed. |
| primary | — | active | `--ki-fab-menu-item-primary-active-overlay` | `var(--ki-button-primary-active-overlay)` | Layer when pressed. |
| primary | — | hover | `--ki-fab-menu-item-primary-hover-bg` | `var(--ki-fab-menu-item-primary-bg)` | Fill when hovered. |
| primary | — | hover | `--ki-fab-menu-item-primary-hover-overlay` | `var(--ki-button-primary-hover-overlay)` | Layer when hovered. |
| secondary | — | active | `--ki-fab-menu-item-active-bg` | `var(--ki-fab-menu-item-bg)` | Fill when pressed. |
| secondary | — | active | `--ki-fab-menu-item-active-overlay` | `var(--ki-button-secondary-active-overlay)` | Layer when pressed. |
| secondary | — | hover | `--ki-fab-menu-item-hover-bg` | onmars `var(--ki-button-secondary-neutral-hover-bg)`, material3 `var(--ki-fab-menu-item-bg)` | Fill when hovered. |
| secondary | — | hover | `--ki-fab-menu-item-hover-overlay` | `var(--ki-button-secondary-hover-overlay)` | Layer when hovered. |
| surface | — | active | `--ki-fab-menu-item-surface-active-bg` | `var(--ki-fab-menu-item-surface-bg)` | Fill when pressed. |
| surface | — | active | `--ki-fab-menu-item-surface-active-overlay` | `var(--ki-button-secondary-active-overlay)` | Layer when pressed. |
| surface | — | hover | `--ki-fab-menu-item-surface-hover-bg` | `var(--ki-fab-menu-item-surface-bg)` | Fill when hovered. |
| surface | — | hover | `--ki-fab-menu-item-surface-hover-overlay` | `var(--ki-button-secondary-hover-overlay)` | Layer when hovered. |
