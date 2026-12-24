# ki-color-picker

> A colour field with a palette, a two-dimensional area, and three sliders.

## When to use

Choose an accent or series colour with an optional preset palette.

## When not to use

Use a choice control for a list of named options.

## Examples

# Using ki-color-picker

Use `value` for the current colour and `swatches` for a comma-separated
palette. The editor accepts hex and space-separated opaque RGB, HSL and
OKLCH. `format` selects the output representation for `ki-change` and
native form data. For colours outside sRGB, the picker reduces OKLCH chroma
while preserving lightness and hue. Set `inline` to keep the editor visible.

Use the named Saturation, Brightness and Hue sliders to adjust each value
with the arrow keys. Swatches are toggle buttons. Escape closes the popup
and returns focus to the trigger.

```html
<ki-color-picker label="Accent colour" name="accent" value="#bc4c26"
  swatches="#bc4c26,#1a9a8a,#4a63c7"></ki-color-picker>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-color-picker`: the default, only the tokens ki-color-picker needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `area-label` (string, default 'Saturation and brightness'): Accessible group name for the saturation and brightness sliders.
- `area-value-label` (string, default 'Saturation {saturation}%, brightness {brightness}%'): Accessible description template for the saturation and brightness group.
- `brightness-label` (string, default 'Brightness'): Visible and accessible label of the brightness slider.
- `choose-label` (string, default 'Choose a colour'): Placeholder until a colour is selected.
- `custom-error` (string | undefined): Application validation message. A new user choice or form reset clears the error.
- `disabled` (boolean, default false): Disable keyboard and pointer interaction.
- `format` ("hex" | "hsl" | "oklch" | "rgb", default 'hex'): Representation used for changes and native form data.
- `hue-label` (string, default 'Hue'): Visible and accessible label of the hue slider.
- `inline` (boolean, default false): Render the editor in place.
- `input-label` (string, default 'Hex or OKLCH'): Visible label of the colour text field.
- `invalid-label` (string, default 'Enter a colour such as #bc4c26 or oklch(0.6 0.16 38).'): Message for an invalid colour.
- `label` (string, required, default 'Colour'): Visible label and name of the editor.
- `name` (string | undefined): Form data key.
- `required` (boolean, default false): A colour must be chosen before submitting.
- `required-label` (string, default 'Choose a colour.'): Message for a required colour left empty.
- `saturation-label` (string, default 'Saturation'): Visible and accessible label of the saturation slider.
- `swatches` (string, default ''): Comma-separated hex palette.
- `swatches-label` (string, default 'Swatches'): Accessible name of the palette.
- `value` (string, default ''): Current opaque colour. Accepts hex or a space-separated RGB, HSL or OKLCH value.

## JavaScript properties

None.

## Slots

None.

## Parts

- `area`: Pointer area for saturation and brightness.
- `swatch`: One palette button.
- `trigger`: Button that opens the colour editor.

## Events

- `ki-change` (CustomEvent<{ value: string }>): A user committed a new colour.
- `input` (Event): Composed input as the colour changes: at most once per frame while the area or a slider is dragged, and for each valid colour typed in the field.
- `change` (Event): Composed change when the person confirms a changed colour.

## Methods

None.

## CSS custom properties

- `--ki-color-picker-area-block-size`: Colour area height. Default: `var(--ki-scale-control-vertical-length)`.
- `--ki-color-picker-black`: Opaque black for the colour area. Default: `var(--ki-surface-black)`.
- `--ki-color-picker-editor-width`: Colour editor width. Default: `var(--ki-popover-max-width)`.
- `--ki-color-picker-gap`: Colour editor spacing. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-color-picker-swatch-size`: Palette tile size. Default: `var(--ki-layout-spacing-7xl)`.
- `--ki-color-picker-thumb-radius`: Hue grip corners. Default: `var(--ki-switch-thumb-radius)`.
- `--ki-color-picker-trigger-border`: Colour field outline. Default: `var(--ki-select-rest-border)`.
- `--ki-color-picker-white`: Opaque white for the colour area. Default: `var(--ki-surface-white)`.
- `--ki-control-size-touch`: Touch target size for controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-corner-control`: Deprecated alias kept for pre-Fase-1 consumers; use ki.radius.md. Default: `var(--ki-radius-md)`.
- `--ki-corner-feature-tile-xs`: Corner radius of an extra-small square feature tile. Default: `var(--ki-radius-component-xs)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-input-rest-label-fg`: Field label color at rest. Default: `var(--ki-text-supporting)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-outline-control`: Outline for empty controls such as fields, checkboxes, radios and switches. Keep at least 3:1 against supported surfaces (s0–s2). Default: onmars `light-dark(#86827b,#7f7c77)`, material3 `light-dark(#79747e,#938f99)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-select-border-width`: Width of the trigger border (1px). Keep the border color visible against surrounding surfaces. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-xxs)`.
- `--ki-select-disabled-bg`: color used by the select component for disabled background. Default: `var(--ki-surface-disabled-base-em)`.
- `--ki-select-disabled-border`: Border color of a disabled trigger. Default: onmars `var(--ki-outline-base-em)`, material3 `var(--ki-outline-low-em)`.
- `--ki-select-disabled-fg`: Text color of a disabled trigger. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-select-disabled-label-fg`: color used by the select component for disabled label foreground. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-select-font-size`: dimension used by the select component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-select-height`: dimension used by the select component for height. Default: onmars `var(--ki-space-12xl)`, material3 `var(--ki-space-14xl)`.
- `--ki-select-hover-bg`: Trigger fill on hover, beneath the hover wash. Default: onmars `var(--ki-select-rest-bg)`, material3 `var(--ki-surface-s3)`.
- `--ki-select-hover-border`: Neutral border color on hover. Use the focus border and ring tokens for keyboard focus. Default: `var(--ki-outline-control-hover)`.
- `--ki-select-hover-fg`: color used by the select component for hover foreground. Default: `var(--ki-text-high-em)`.
- `--ki-select-label-font-size`: Label font size (13px). Default: onmars `var(--ki-typography-size-body-1)`, material3 `var(--ki-typography-size-caption-1)`.
- `--ki-select-label-font-weight`: font weight used by the select component for label font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-select-label-gap`: dimension used by the select component for label gap. Default: `var(--ki-space-xs)`.
- `--ki-select-label-line-height`: Label line height (20px). Default: onmars `var(--ki-typography-line-height-para)`, material3 `var(--ki-typography-line-height-caption-1)`.
- `--ki-select-line-height`: Trigger value line height (24px). Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-select-padding-inline`: dimension used by the select component for padding inline. Default: `var(--ki-space-lg)`.
- `--ki-select-radius`: 10px trigger corner radius, linked to the component radius scale. Default: onmars `var(--ki-radius-component-md)`, material3 `var(--ki-radius-component-xs)`.
- `--ki-select-rest-bg`: Resting trigger background. The default adapts to the color scheme. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s2)`.
- `--ki-select-rest-fg`: color used by the select component for rest foreground. Default: `var(--ki-text-high-em)`.
- `--ki-slider-thumb-size`: Diameter of the visible grip within the pointer target. Default: `var(--ki-glyph-size-md)`.
- `--ki-surface-disabled-low-em`: semantic color for surface disabled low em. Default: onmars `light-dark(var(--ki-color-gray-200),var(--ki-color-white-12))`, material3 `light-dark(#e7e0ec,var(--ki-color-white-12))`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-surface-pressed-overlay-inverse`: Pressed overlay for light-toned fills such as secondary buttons. It strengthens the hover overlay from 3% to 5% in either scheme. Default: onmars `light-dark(var(--ki-color-black-5),var(--ki-color-white-5))`, material3 `var(--ki-color-black-5)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-2`: semantic dimension for typography size body 2. Default: `var(--ki-font-size-body-2)`.
