# ki-source

> Declares one named source for a `ki-sources` list.

## When to use

As a direct child of `ki-sources`. In HTML provide an `id`,
`title` and either a destination or a local excerpt. In guarded specs
use `source-id` as the identifier on both the source and its citations.

## When not to use

For standalone links outside a source list; use `ki-link`.
For static pages, search engines and agents, give the source an id and a
direct `<a href="https://example.org/study">Study</a>`. Its name and
destination take precedence over the title and href on ki-source.

## Examples

# Using ki-source

Declare a source directly inside the default slot of `ki-sources`.

```html
<ki-sources open>
  <ki-source id="methods" href="/methods" title="Study design" snippet="How the study ran."></ki-source>
</ki-sources>
```

Use a unique identifier in the current document or shadow root. In a
guarded spec, use the `source-id` prop instead of the native `id`. The
disclosure displays the hostname from the resolved URL.

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Use a direct anchor in the default slot, with visible text or an accessible label and an HTTP(S) or relative destination. `id` (or `source-id`) still identifies the source for citations. The anchor supplies the name and destination in place of the source’s `title` and `href`. The attribute form links after registration.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-sources open>
  <ki-source id="study" snippet="Methods and results">
    <a href="https://example.org/study">Study report</a>
  </ki-source>
</ki-sources>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-source`: the default, only the tokens ki-source needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `href` (string | undefined, URL): Source destination. Accepts HTTP(S) URLs and relative web references. The source list shows the resolved hostname. The attribute form links after registration. A direct child anchor owns its own URL and link attributes. Omit for a local excerpt with no navigation destination.
- `snippet` (string | undefined): Plain-text excerpt displayed in the source card. Required when there is no destination.
- `source-id` (string | undefined): Source identifier in this document or shadow root. Overrides the native HTML `id` when set. Use this value in guarded specs and in citation refs.
- `title` (string | undefined, required): Plain-text title of the generated source link. In HTML use the `title` attribute. A direct anchor supplies its own visible and accessible name.

## JavaScript properties

None.

## Slots

- (default): Direct native source link. Use a named HTTP(S) or relative web link.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-source-card-border-width`: Border width of a source card. Default: `var(--ki-source-reference-hairline)`.
- `--ki-source-card-radius`: Corner radius of a source card. Default: `var(--ki-source-reference-card-radius)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
