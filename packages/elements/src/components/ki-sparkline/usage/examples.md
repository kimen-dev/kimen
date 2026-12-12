# Sparkline examples

```html
<ki-stat label="Runs" value="18" delta="3">
  <ki-sparkline slot="chart" values="5,8,7,9,13,15,18" height="36"
    label="Runs, last seven days" area></ki-sparkline>
</ki-stat>
```

Set `width` for an inline cell or sentence. Omit it to fill the parent.
Assign a number array or use a comma-separated attribute. Use a label that
names the metric and period. The guarded catalog also requires a heading
and description so agents provide a subject and finding.

## Bars

Set `type="bar"` to draw one bar per value instead of a line.

```html
<ki-stat label="Net change" value="+4">
  <ki-sparkline slot="chart" type="bar" values="3,-2,5,-4,6,2,4" height="36"
    label="Net change, last seven days"
    description="Gains outweigh losses over the week"></ki-sparkline>
</ki-stat>
```

Bars rise from one shared zero baseline. Positive values extend above it and
negative values below it, all on one scale. A zero value draws no bar. The area
fill and the endpoint dot belong to the line form only. The name and the
description match the line form. Set `--ki-sparkline-bar-radius` and
`--ki-sparkline-bar-gap` to square the corners or change the spacing.
