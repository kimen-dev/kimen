# ki-fab

> The primary action of a screen, as an icon or an extended control with a visible label.

## When to use

give a mobile screen one primary action, such as composing a draft or creating a project. Supply a descriptive label and a registered icon or decorative icon slot. Reserve page clearance for fixed placement, and leave the action binding unset for native link navigation.

## When not to use

for secondary or destructive actions, for multiple actions on the same screen, or on a desktop screen that already has a visible primary ki-button.
For static pages, search engines and agents, use a direct `<a href="/compose">Compose</a>`.
The anchor owns navigation and its accessible name. An icon-only link may
use aria-label. The href attribute on ki-fab links after registration.

## Examples

# Using ki-fab

Use one FAB for the primary action of a screen. Give it a localized `label`
in every layout. Import each Lucide glyph before mounting a FAB that names it.
Use the native `click` event to call your application's action handler.

```js
import '@kimen/elements/icons/pencil';
import { defineCustomElement } from '@kimen/elements/ki-fab';

defineCustomElement();

document.querySelector('#compose')?.addEventListener('click', openComposer);
```

```html
<ki-fab id="compose" label="Compose" icon-name="pencil"></ki-fab>
```

Use `href` when activation takes the user to a destination. To supply a custom
glyph, use the `icon` slot with decorative, noninteractive content.

```html
<ki-fab label="New project" href="/projects/new" variant="primary" extended>
  <svg slot="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false">
    <path d="M5 12h14M12 5v14"></path>
  </svg>
</ki-fab>
```

Place a fixed FAB after the main content so its tab stop follows the page's
controls. Reserve bottom space so the last item can scroll above it. Set
`--ki-fab-mobile-nav-block-size` to the height of the fixed navigation when
present, excluding the safe area.

```html
<main class="compose-page">
  <!-- Page content -->
</main>
<ki-fab label="Compose" icon-name="pencil" position="fixed" extended collapse-on-scroll></ki-fab>
```

```css
:root {
  --ki-fab-mobile-nav-block-size: var(--app-mobile-nav-height, 0px);
  --compose-clearance: calc(
    var(--ki-fab-size) + 2 * var(--ki-fab-offset) +
      var(--ki-fab-mobile-nav-block-size) + env(safe-area-inset-bottom, 0px)
  );
  scroll-padding-block-end: var(--compose-clearance);
}

.compose-page {
  padding-block-end: var(--compose-clearance);
}
```

The clearance above uses the default `md` size. Adjust it for a larger FAB
and use the actual expanded height if the label wraps. The label hides as the
user scrolls down the document and reappears on upward scroll. The native
control retains its accessible name and focus.

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Put one direct anchor in the default slot. The anchor owns the visible and accessible label and destination, superseding `label` and `href` on the FAB. Put visible text inside the anchor so readers can find the link before registration. For the icon-only layout, omit `extended`. Once registered, the FAB hides the text visually and keeps it as the link’s accessible name. The `href` attribute form links after registration.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-fab icon-name="pencil">
  <a href="/messages/new">Compose</a>
</ki-fab>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-fab`: the default, only the tokens ki-fab needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `collapse-on-scroll` (boolean, default false): Compact an extended FAB on viewport scroll down and restore on scroll up.
- `extended` (boolean, default false): Show the action label next to its icon.
- `href` (string | undefined, URL): A nonempty destination renders an anchor after registration. Relative URLs and fragments retain native resolution. A direct child anchor takes precedence.
- `icon-name` (string | undefined): Registered Lucide name. Import the icon module before rendering. The icon slot takes precedence.
- `label` (string | undefined, required): Accessible name of the generated action. Also its visible text in the extended state.
- `position` ("fixed" | "static", default 'static'): Fixed sits at the viewport's block-end inline-end corner. Reserve page clearance there.
- `size` ("lg" | "md" | "xl", default 'md'): Square footprint when icon-only, and minimum size when extended.
- `variant` ("primary" | "secondary" | "surface", default 'secondary'): Surface and ink: strong primary, tinted secondary or raised surface.

## JavaScript properties

None.

## Slots

- (default): Direct native link. Use a short label or give an icon-only link an aria-label.
- `icon`: Decorative, noninteractive icon replacing the named glyph.

## Parts

- `control`: The native button or link, including its surface and focus ring.
- `icon`: Wrapper for the decorative named or slotted glyph.
- `label`: Visible label of an extended FAB.

## Events

- `click` (Event): Native activation click. The page or guarded renderer handles the declared action.

## Methods

None.

## Other CSS custom properties

- `--ki-button-lg-radius`: Corner radius for lg buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-lg)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xl-radius`: Corner radius for xl buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-round)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-fab-backdrop-filter`: Complete optional filter behind the FAB. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-fab-bg`: Tinted secondary FAB fill. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-fab-bg-image`: Optional layer painted over the FAB fill. Default: `var(--ki-surface-image-none)`.
- `--ki-fab-coarse-min-size`: Minimum FAB and action target with a coarse pointer. Default: `var(--ki-layout-floating-action-md)`.
- `--ki-fab-collapse-duration`: Duration of the extended FAB footprint change. Default: `var(--ki-motion-duration-short-4)`.
- `--ki-fab-collapse-easing`: Easing of the extended FAB footprint change. Default: `var(--ki-motion-easing-standard)`.
- `--ki-fab-fg`: Ink on the tinted secondary FAB. Default: `var(--ki-text-primary-on-primary-light)`.
- `--ki-fab-font-family`: Typeface for FAB labels. Default: `var(--ki-typography-family-body)`.
- `--ki-fab-font-size`: Text size for extended FAB labels. Default: onmars `var(--ki-button-lg-font-size)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-fab-font-weight`: Text weight for extended FAB labels. Default: onmars `var(--ki-button-font-weight)`, material3 `var(--ki-typography-weight-body-semibold)`.
- `--ki-fab-forced-colors-border-width`: Boundary width for the FAB in forced colors. Default: `var(--ki-typography-visually-hidden-size)`.
- `--ki-fab-gap`: Space between icon and label in an extended FAB. Default: onmars `var(--ki-button-lg-gap)`, material3 `var(--ki-layout-spacing-md)`.
- `--ki-fab-icon-size`: Glyph size of the default FAB. Default: onmars `var(--ki-button-lg-icon-size)`, material3 `var(--ki-glyph-size-lg)`.
- `--ki-fab-lg-font-size`: Text size for extended lg and xl FAB labels. Default: onmars `var(--ki-typography-size-title-2)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-fab-lg-font-weight`: Text weight for extended lg and xl FAB labels. Default: onmars `var(--ki-typography-weight-body-medium)`, material3 `var(--ki-typography-weight-body-semibold)`.
- `--ki-fab-lg-gap`: Space between icon and label in an extended lg and xl FAB. Default: `var(--ki-layout-spacing-md)`.
- `--ki-fab-lg-icon-size`: Glyph size of the medium FAB. Default: onmars `var(--ki-space-7xl)`, material3 `var(--ki-layout-floating-action-lg-icon)`.
- `--ki-fab-lg-line-height`: Line height for extended lg and xl FAB labels. Default: onmars `var(--ki-typography-line-height-title-2)`, material3 `var(--ki-typography-line-height-body-2)`.
- `--ki-fab-lg-padding-block`: Block padding of an extended lg or xl FAB. Default: `var(--ki-fab-lg-gap)`.
- `--ki-fab-lg-padding-inline-end`: Inline end padding of an extended lg and xl FAB. Default: `var(--ki-layout-spacing-4xl)`.
- `--ki-fab-lg-padding-inline-start`: Inline start padding of an extended lg and xl FAB. Default: `var(--ki-layout-spacing-3xl)`.
- `--ki-fab-lg-radius`: Corner radius of the medium FAB. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-4xl)`.
- `--ki-fab-lg-size`: Minimum footprint of the medium FAB. Default: onmars `var(--ki-space-16xl)`, material3 `var(--ki-layout-floating-action-lg)`.
- `--ki-fab-line-height`: Line height for extended FAB labels. Default: onmars `var(--ki-button-lg-line-height)`, material3 `var(--ki-typography-line-height-body-2)`.
- `--ki-fab-mobile-nav-block-size`: Height to reserve for mobile navigation, excluding the safe-area inset. Default: `var(--ki-layout-spacing-zero)`.
- `--ki-fab-offset`: Fixed FAB gap to the viewport edge or mobile navigation. Default: `var(--ki-layout-spacing-3xl)`.
- `--ki-fab-padding-block`: Block padding of an extended FAB. Default: onmars `var(--ki-button-padding-block)`, material3 `var(--ki-fab-gap)`.
- `--ki-fab-padding-inline-end`: Inline end padding of an extended FAB. Default: onmars `var(--ki-button-lg-padding-inline)`, material3 `var(--ki-layout-spacing-4xl)`.
- `--ki-fab-padding-inline-start`: Inline start padding of an extended FAB. Default: onmars `var(--ki-button-lg-padding-inline)`, material3 `var(--ki-layout-spacing-3xl)`.
- `--ki-fab-primary-bg`: Strong primary FAB fill. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-fab-primary-fg`: Ink on the strong primary FAB. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-fab-radius`: Corner radius of the default FAB size. Default: onmars `var(--ki-button-lg-radius)`, material3 `var(--ki-radius-component-2xl)`.
- `--ki-fab-shadow`: Resting FAB elevation. Default: onmars `var(--ki-elevation-e2)`, material3 `var(--ki-elevation-e3)`.
- `--ki-fab-size`: Minimum FAB footprint in the default size. Default: onmars `var(--ki-button-lg-height)`, material3 `var(--ki-layout-floating-action-md)`.
- `--ki-fab-state-easing`: Easing for hover and press transitions. Default: onmars `var(--ki-motion-easing-standard)`, material3 `var(--ki-motion-easing-out)`.
- `--ki-fab-surface-bg`: Raised surface FAB fill. Default: `var(--ki-surface-s1)`.
- `--ki-fab-surface-fg`: Ink on the raised surface FAB. Default: `var(--ki-text-primary-high-em)`.
- `--ki-fab-xl-icon-size`: Glyph size of the large FAB. Default: onmars `var(--ki-space-7xl)`, material3 `var(--ki-layout-floating-action-xl-icon)`.
- `--ki-fab-xl-radius`: Corner radius of the large FAB. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-6xl)`.
- `--ki-fab-xl-size`: Minimum footprint of the large FAB. Default: onmars `var(--ki-space-16xl)`, material3 `var(--ki-layout-floating-action-xl)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | hover | `--ki-fab-hover-shadow` | onmars `var(--ki-elevation-e3)`, material3 `var(--ki-elevation-e4)` | FAB elevation for a pointer that can hover. |
| primary | — | active | `--ki-fab-primary-active-bg` | `var(--ki-fab-primary-bg)` | Fill when pressed. |
| primary | — | active | `--ki-fab-primary-active-overlay` | `var(--ki-button-primary-active-overlay)` | Layer when pressed. |
| primary | — | hover | `--ki-fab-primary-hover-bg` | onmars `var(--ki-button-primary-neutral-hover-bg)`, material3 `var(--ki-fab-primary-bg)` | Fill when hovered. |
| primary | — | hover | `--ki-fab-primary-hover-overlay` | `var(--ki-button-primary-hover-overlay)` | Layer when hovered. |
| secondary | — | active | `--ki-fab-active-bg` | `var(--ki-fab-bg)` | Fill when pressed. |
| secondary | — | active | `--ki-fab-active-overlay` | `var(--ki-button-secondary-active-overlay)` | Layer when pressed. |
| secondary | — | hover | `--ki-fab-hover-bg` | `var(--ki-fab-bg)` | Fill when hovered: the resting tint under the hover layer. |
| secondary | — | hover | `--ki-fab-hover-overlay` | `var(--ki-button-secondary-hover-overlay)` | Layer when hovered. |
| surface | — | active | `--ki-fab-surface-active-bg` | `var(--ki-fab-surface-bg)` | Fill when pressed. |
| surface | — | active | `--ki-fab-surface-active-overlay` | `var(--ki-button-secondary-active-overlay)` | Layer when pressed. |
| surface | — | hover | `--ki-fab-surface-hover-bg` | onmars `var(--ki-button-secondary-neutral-hover-bg)`, material3 `var(--ki-fab-surface-bg)` | Fill when hovered. |
| surface | — | hover | `--ki-fab-surface-hover-overlay` | `var(--ki-button-secondary-hover-overlay)` | Layer when hovered. |
