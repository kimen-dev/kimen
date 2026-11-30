# Using ki-color-picker

Use `value` for the current colour and `swatches` for a comma-separated
palette. The editor accepts hex and space-separated opaque RGB, HSL and
OKLCH. `format` selects the output representation for `ki-change` and
native form data. OKLCH colours outside sRGB are clipped to sRGB. Set `inline`
to keep the colour editor visible.

Use Left and Right for saturation and Up and Down for brightness. Hold Shift
for larger steps. The picker announces both dimensions, and the hue slider
and swatches each have their own keyboard controls. Escape closes the popup
and returns focus to the trigger.

```html
<ki-color-picker label="Accent colour" name="accent" value="#bc4c26"
  swatches="#bc4c26,#1a9a8a,#4a63c7"></ki-color-picker>
```
