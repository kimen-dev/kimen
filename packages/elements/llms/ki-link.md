# ki-link

> A native navigation link with Kimen ink, underline, and focus styles. For script-free HTML, author a direct `<a href>` in the default slot. It supplies all navigation attributes and content, including any trailing icon or new-tab announcement. `variant` and `underline` still apply.

## When to use

navigate to a page, section, or resource. Use a descriptive label and keep the default underline in running text. Leave the action binding unset for native navigation.

## When not to use

perform an action on the current page. Use ki-button variant="ghost" for that. For script-free navigation, use a native anchor directly or in the default slot.

## Examples

## Read a related page

For script-free HTML, author a native `<a href>` or put one in the default
slot of `ki-link`. Load `@kimen/tokens/css/base` for link styles before
registration. The `href` prop on `ki-link` creates a link only after registration.

```html
<p>Read the <ki-link><a href="/docs/catalog">catalog contract</a></ki-link> before adding a component.</p>
```

## Open an external resource

For a slotted link, put native attributes and all link content inside the
anchor, including any decorative icon, trailing content, and new-tab
announcement. The host's `href`, `target`, `rel`, `download`, `external`,
and `external-label` props and the `end` slot have no effect in this mode.

```html
<ki-link>
  <a href="https://github.com/kimen-dev/kimen" target="_blank" rel="noopener">Source on GitHub (opens in a new tab)</a>
</ki-link>
```

## Link from standalone navigation

```html
<nav aria-label="Resources">
  <ki-link href="/docs" underline="hover">Documentation</ki-link>
  <ki-link href="/changelog" variant="neutral" underline="hover">Changelog</ki-link>
</nav>
```

## Add a trailing icon

Register the `arrow-right` glyph with `@kimen/elements/icons/arrow-right` and
define `ki-icon`. The `end` slot spaces the icon using the link's icon gap
token. Keep the icon's default inherited size to use the link's icon size.

```html
<ki-link href="/docs/catalog" variant="neutral" style="--ki-link-font-weight: 500">
  Catalog contract<ki-icon slot="end" name="arrow-right"></ki-icon>
</ki-link>
```

## Navigate from a guarded surface

Supply `href` and the default text slot. The surface URL policy applies.
Leave the action binding unset for native navigation.

```json
{
  "version": 1,
  "root": {
    "component": "ki-link",
    "props": { "href": "/docs/catalog" },
    "slots": { "": ["Catalog contract"] }
  }
}
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-link`: the default, only the tokens ki-link needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `download` (string | undefined): Native download attribute. Set it to an empty string to let the browser choose the file name, or supply a suggested file name.
- `external` (boolean, default false): Requests a new tab with noopener and adds an icon and an accessible announcement. An explicit download still follows native download rules.
- `external-label` (string, default '(opens in a new tab)'): Localizable text appended to the accessible name in external mode.
- `href` (string | undefined, required, URL): Destination URL in attribute mode. Required in guarded surfaces.
- `rel` (string | undefined): Space-separated native link relationships. External links always include noopener.
- `target` (string | undefined): Native browsing-context name. External links use _blank.
- `underline` ("always" | "hover", default 'always'): Keep the underline in running text. Use hover for standalone navigation, where placement identifies the link and keyboard focus still underlines it.
- `variant` ("neutral" | "primary", default 'primary'): Ink role. Primary uses accent ink and neutral uses body ink.

## Slots

- (default): A native a[href] for script-free navigation, or descriptive phrasing content for the href prop. Keep interactive controls out of the link.
- `end`: Trailing icon before the external marker in attribute mode. In native anchor mode, put the icon inside the anchor.

## Parts

- `link`: The internal anchor when the default slot has no direct a[href].

## Events

None.

## Methods

None.

## Other CSS custom properties

- `--ki-control-size-touch`: Touch target size for controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-link-bg`: Transparent backing for primary link text. Default: `var(--ki-surface-transparent)`.
- `--ki-link-bg-image`: Optional image overlay for link backing. Default: `var(--ki-surface-image-none)`.
- `--ki-link-fg`: Accent ink for primary links. Default: `var(--ki-text-primary-high-em)`.
- `--ki-link-font-family`: Body typeface used by link text. Default: `var(--ki-typography-family-body)`.
- `--ki-link-font-weight`: Link weight. Defaults to the surrounding text weight. Default: `inherit`.
- `--ki-link-icon-gap`: Spacing before each trailing icon. Default: `var(--ki-typography-inline-icon-gap)`.
- `--ki-link-icon-size`: Trailing and external icon edge. Default: `var(--ki-typography-inline-icon-size)`.
- `--ki-link-neutral-bg`: Transparent backing for neutral link text. Default: `var(--ki-surface-transparent)`.
- `--ki-link-neutral-fg`: Body ink for neutral links. Default: `var(--ki-text-high-em)`.
- `--ki-link-radius`: Corner radius used by the link focus outline. Default: `var(--ki-corner-inline)`.
- `--ki-link-underline-offset`: Space between link text and its underline. Default: `var(--ki-typography-underline-offset)`.
- `--ki-link-underline-thickness`: Resting underline thickness. Default: `var(--ki-typography-underline-thickness)`.
- `--ki-link-underline-thickness-hover`: Underline thickness under a hover-capable pointer. Default: `var(--ki-typography-underline-thickness-hover)`.
- `--ki-motion-action-press-scale`: Pressed action scale for controls using the shared motion treatment. Default: onmars `var(--ki-press-scale-action)`, material3 `var(--ki-press-scale-none)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| neutral | — | hover | `--ki-link-neutral-hover-fg` | `inherit` | Neutral hover ink. Defaults to the resting ink. |
| primary | — | hover | `--ki-link-hover-fg` | `inherit` | Primary hover ink. Defaults to the resting ink. |
