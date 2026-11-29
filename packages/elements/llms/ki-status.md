# ki-status

> A tiny, non-interactive status dot that marks the state of a nearby item.

## When to use

mark a state with minimal footprint adjacent to (or overlaid
on) the item it describes: presence on an avatar, health of a service
list entry, connection state in a toolbar. Label it (`label`) or pair it
with adjacent visible text — color is never the only carrier of the
meaning (WCAG 1.4.1).

## When not to use

short labeled status text (that pill is ki-badge — this dot
never renders text), notification counters or the overlay attachment
mechanism (a future, separate nav-badge concern), messages that need
attention or announcement (ki-alert — the dot has no live region),
progress or loading (ki-progress). An unlabeled dot without adjacent
visible text is an authoring mistake (WCAG 1.4.1).

## Examples

`tone` declares semantic intent and `label` exposes the dot as a named non-interactive image; an unrecognized tone keeps the neutral appearance:

```html
<ki-status tone="success" label="Online"></ki-status>
<ki-status tone="danger" label="Build failing"></ki-status>
```

Without a `label` the dot is decorative and contributes nothing to the accessibility tree — adjacent visible text must then carry the meaning (color is never the only carrier, WCAG 1.4.1):

```html
<p><ki-status tone="success"></ki-status> Online</p>
```

`ring` keeps the dot distinguishable over media; positioning the overlay is the consumer's layout concern, and the ring never shifts layout:

```html
<div style="position: relative">
  <img src="avatar.png" alt="" />
  <ki-status
    tone="success"
    ring
    label="Online"
    style="position: absolute; inset-block-end: 0; inset-inline-end: 0"
  ></ki-status>
</div>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-status`: the default, only the tokens ki-status needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string | undefined): Accessible name for the state ("Online", "Build failing"). With a label the dot is exposed to assistive technology as a named non-interactive image (role `img`); without one it is decorative and contributes nothing to the accessibility tree — the meaning must then live in adjacent visible text (FR-003, FR-008). The label is never rendered visually: visible status text belongs to ki-badge. Runtime changes are not announced (no live region, FR-005).
- `ring` (boolean, default false): Enable to separate the dot from a photo or other media. The ring paints outside the dot without shifting layout. Set its width and color with the `--ki-status-ring-*` tokens.
- `tone` ("danger" | "info" | "neutral" | "success" | "warning", default 'neutral'): Semantic intent, never appearance: each tone resolves its fill from the per-theme `--ki-status-{tone}-color` tokens. An unrecognized value matches no style selector, so the dot keeps the neutral appearance (fallback by CSS construction — no validation code, FR-007).

## Slots

None.

## Parts

- `dot`: The dot itself: size, tone fill, radius, ring and effects.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-emphasized-decelerate`: Decelerating curve for expressive entrances. Onmars uses its shared deceleration curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0.05,0.7,0.1,1)`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-status-danger-color`: Fill of the danger dot. Default: `var(--ki-surface-danger-med-em)`.
- `--ki-status-info-color`: Fill of the info dot. Use a shade that reaches 3:1 against the page in both schemes. Default: `var(--ki-surface-info-high-em)`.
- `--ki-status-neutral-color`: Neutral dot fill. Keep at least 3:1 against the page surface in either scheme. Default: `var(--ki-outline-control)`.
- `--ki-status-radius`: Corner radius of the dot. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-status-ring-color`: Color of the optional ring. The scheme-aware ring separates the dot from media behind it. Default: `var(--ki-outline-inverse-black)`.
- `--ki-status-ring-width`: dimension used by the status component for the separating ring: the 2px stroke on every Outline=True Status variant (FR-002). Default: `var(--ki-space-xxs)`.
- `--ki-status-shadow`: Shadow and inner highlight of the status dot. Onmars v2 keeps the dot flat. Default: onmars `var(--ki-effect-component-primary-default-shadow)`, material3 `0 0 0 0 var(--ki-color-transparent-black)`.
- `--ki-status-size`: 4px diameter of the status dot. Default: onmars `var(--ki-space-md)`, material3 `var(--ki-space-sm)`.
- `--ki-status-success-color`: Fill of the success dot. Default: `var(--ki-surface-success-med-em)`.
- `--ki-status-warning-color`: Fill of the warning dot. Uses a stronger warning color to reach 3:1 against the page. Default: `var(--ki-text-warning-high-em)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
