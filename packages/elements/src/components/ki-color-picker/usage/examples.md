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
