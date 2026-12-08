# ki-radio

> One option in a token-styled radio group.

## When to use

place inside `ki-radio-group` when a person must choose
exactly one of a small visible set.

## When not to use

`ki-radio` standalone, multiple selection,
or authored selection state; set the parent group's `value` instead.

## Examples

Each option is a `ki-radio` child of a `ki-radio-group`; the slotted text is the option's accessible name and activation surface, and `value` is what the group submits when the option is selected:

```html
<ki-radio-group label="Delivery speed" name="delivery">
  <ki-radio value="standard">Standard (3–5 days)</ki-radio>
  <ki-radio value="express">Express (1–2 days)</ki-radio>
</ki-radio-group>
```

A disabled option cannot be selected or focused, and group arrow navigation skips it:

```html
<ki-radio-group label="Plan" name="plan" value="pro">
  <ki-radio value="free">Free</ki-radio>
  <ki-radio value="pro">Pro</ki-radio>
  <ki-radio value="enterprise" disabled>Enterprise (contact sales)</ki-radio>
</ki-radio-group>
```

Selection is never authored on the option — the parent group's `value` selects the matching option:

```html
<ki-radio-group label="Theme" name="theme" value="dark">
  <ki-radio value="light">Light</ki-radio>
  <ki-radio value="dark">Dark</ki-radio>
  <ki-radio value="system">Match system</ki-radio>
</ki-radio-group>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-radio`: the default, only the tokens ki-radio needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `disabled` (boolean, default false): Prevents this option from being selected or focused. Disabled options are skipped by group arrow navigation and omitted from form submission when selected before becoming disabled. When NOT to use: do not use disabled as a temporary loading state.
- `value` (string, default 'on'): Submission value projected by the parent `ki-radio-group` when this option is selected. Omit for native radio parity with value `"on"`. When NOT to use: do not use `value` to author selection; set the group's `value` property or attribute.

## JavaScript properties

None.

## Slots

- (default): Option label. This is the accessible name and activation surface.

## Parts

- `control`: Visual ring and selected dot.
- `label`: Wrapper around the option label.

## Events

None.

## Methods

None.

## Other CSS custom properties

- `--ki-control-size-touch`: Touch target size for controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-effect-component-primary-default-shadow`: Resting primary surface shadow and inner highlight. Set the shared backdrop filter separately to add blur. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 1px 3px 1px rgba(0,0,0,0.15)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-emphasized-out`: Expressive exit curve for selected controls. Onmars eases out without overshoot. Default: `var(--ki-easing-spring)`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-radio-border-width`: dimension used by the radio component for border width. Default: `var(--ki-space-xxs)`.
- `--ki-radio-control-radius`: dimension used by the radio component for control radius. Default: `var(--ki-radius-round)`.
- `--ki-radio-control-size`: dimension used by the radio component for control size. Default: `var(--ki-space-5xl)`.
- `--ki-radio-dot-shadow`: Shadow that lifts the selected dot from the radio fill. Default: onmars `var(--ki-effect-small-dark-shadow)`, material3 `0 0 0 0 var(--ki-color-transparent-black)`.
- `--ki-radio-dot-size`: dimension used by the radio component for dot size. Default: `var(--ki-space-md)`.
- `--ki-radio-gap`: 12px gap between the radio and its label at the medium size. Default: `var(--ki-space-xl)`.
- `--ki-radio-label-font-size`: Label font size (15px). Default: `var(--ki-typography-size-body-2)`.
- `--ki-radio-label-font-weight`: font weight used by the radio component for label font weight. Default: `var(--ki-typography-weight-body-normal)`.
- `--ki-radio-label-line-height`: dimension used by the radio component for label line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-radio-min-target`: dimension used by the radio component for min target. Default: `var(--ki-space-7xl)`.
- `--ki-surface-special-dark-s0-light-s2`: semantic color for surface special dark s0 light s2. Default: `light-dark(var(--ki-surface-s2),var(--ki-surface-s0))`.
- `--ki-surface-special-light-s0-dark-s4`: semantic color for surface special light s0 dark s4. Default: `light-dark(var(--ki-surface-s0),var(--ki-surface-s4))`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | focus | `--ki-radio-focus-ring-color` | `var(--ki-focus-ring-color)` | color used by the radio component for focus ring color. |
| — | — | focus | `--ki-radio-focus-ring-offset` | `var(--ki-focus-ring-offset)` | dimension used by the radio component for focus ring offset. |
| — | — | focus | `--ki-radio-focus-ring-shadow` | `var(--ki-focus-primary)` | 3px focus glow. Pair it with the opaque focus indicator. |
| — | — | focus | `--ki-radio-focus-ring-width` | `var(--ki-focus-ring-width)` | dimension used by the radio component for focus ring width. |
| — | — | selected-active | `--ki-radio-selected-active-bg` | onmars `var(--ki-surface-primary-med-em)`, material3 `var(--ki-surface-s0)` | Fill of a selected radio while pressed. The pressed overlay supplies the visible change. |
| — | — | selected-active | `--ki-radio-selected-active-border` | onmars `var(--ki-surface-primary-med-em)`, material3 `var(--ki-outline-primary-high-em)` | color used by the radio component for selected active border (same as the fill: borderless look). |
| — | — | selected-active | `--ki-radio-selected-active-fg` | onmars `var(--ki-text-primary-on-primary)`, material3 `var(--ki-surface-primary-high-em)` | color used by the radio component for selected active foreground. |
| — | — | selected-active | `--ki-radio-selected-active-overlay` | `var(--ki-state-layer-pressed)` | Overlay on a selected radio while pressed. Keep the change visible during keyboard use with reduced motion. |
| — | — | selected-disabled | `--ki-radio-selected-disabled-bg` | onmars `var(--ki-surface-disabled-med-em)`, material3 `var(--ki-surface-disabled-low-em)` | Selected disabled background. |
| — | — | selected-disabled | `--ki-radio-selected-disabled-border` | onmars `var(--ki-surface-disabled-med-em)`, material3 `var(--ki-outline-med-em)` | color used by the radio component for selected disabled border (same as the fill: borderless look). |
| — | — | selected-disabled | `--ki-radio-selected-disabled-fg` | onmars `var(--ki-surface-disabled-base-em)`, material3 `var(--ki-text-muted)` | Dot color of a selected, disabled radio. Keep it distinguishable from the muted fill. |
| — | — | selected-hover | `--ki-radio-selected-hover-bg` | onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-surface-primary-base-em-alpha)` | Fill of a selected radio on hover. Keep the state distinct from rest in both schemes. |
| — | — | selected-hover | `--ki-radio-selected-hover-border` | onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-outline-primary-high-em)` | color used by the radio component for selected hover border (same as the fill: borderless look). |
| — | — | selected-hover | `--ki-radio-selected-hover-fg` | onmars `var(--ki-text-primary-on-primary)`, material3 `var(--ki-surface-primary-high-em)` | color used by the radio component for selected hover foreground. |
| — | — | selected-rest | `--ki-radio-selected-rest-bg` | onmars `var(--ki-surface-primary-med-em)`, material3 `var(--ki-surface-s0)` | Resting fill of a selected radio. Uses brand color behind the contrasting dot. |
| — | — | selected-rest | `--ki-radio-selected-rest-border` | onmars `var(--ki-surface-primary-med-em)`, material3 `var(--ki-outline-primary-high-em)` | Border of a selected radio at rest. It matches the fill for a flat edge. |
| — | — | selected-rest | `--ki-radio-selected-rest-fg` | onmars `var(--ki-text-primary-on-primary)`, material3 `var(--ki-surface-primary-high-em)` | Color of the 8px selected dot. |
| — | — | unselected-active | `--ki-radio-unselected-active-bg` | onmars `var(--ki-surface-s2)`, material3 `var(--ki-surface-primary-low-em-alpha)` | color used by the radio component for unselected active background. Brief §1: neutral surface em ramp one step above hover (s1→s2), matching ki-checkbox unchecked active; the primary-tinted alpha stays in radio.material3. |
| — | — | unselected-active | `--ki-radio-unselected-active-border` | `var(--ki-outline-primary-high-em)` | color used by the radio component for unselected active border. |
| — | — | unselected-active | `--ki-radio-unselected-active-fg` | `var(--ki-text-primary-high-em)` | color used by the radio component for unselected active foreground. |
| — | — | unselected-disabled | `--ki-radio-unselected-disabled-bg` | onmars `var(--ki-surface-disabled-med-em)`, material3 `var(--ki-surface-disabled-low-em)` | Unselected disabled background. |
| — | — | unselected-disabled | `--ki-radio-unselected-disabled-border` | onmars `var(--ki-surface-disabled-med-em)`, material3 `var(--ki-outline-med-em)` | Border of a disabled, unselected radio. It matches the fill for a flat edge. |
| — | — | unselected-disabled | `--ki-radio-unselected-disabled-fg` | onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)` | color used by the radio component for unselected disabled dot color (dot is hidden unselected; kept coherent with the disabled ladder, retiring the deprecated ki.text.muted alias). |
| — | — | unselected-hover | `--ki-radio-unselected-hover-bg` | onmars `var(--ki-surface-s1)`, material3 `var(--ki-surface-primary-base-em-alpha)` | color used by the radio component for unselected hover background. Brief §1: onmars hover is neutral (hover overlay / surface em ramp), matching ki-checkbox unchecked hover (s1); the former primary-tinted alpha is the M3 state-layer pattern and stays in radio.material3. |
| — | — | unselected-hover | `--ki-radio-unselected-hover-border` | onmars `var(--ki-outline-primary-high-em)`, material3 `var(--ki-outline-control-hover)` | color used by the radio component for unselected hover border. |
| — | — | unselected-hover | `--ki-radio-unselected-hover-fg` | `var(--ki-text-primary-high-em)` | color used by the radio component for unselected hover foreground. |
| — | — | unselected-rest | `--ki-radio-unselected-rest-bg` | `var(--ki-surface-s0)` | color used by the radio component for unselected rest background. |
| — | — | unselected-rest | `--ki-radio-unselected-rest-border` | `var(--ki-outline-control)` | color used by the radio component for unselected rest border. |
| — | — | unselected-rest | `--ki-radio-unselected-rest-fg` | `var(--ki-text-primary-high-em)` | color used by the radio component for unselected rest foreground. |
