# Chart examples

Use a bar to compare categories, a line for change over time, an area for one
series whose volume matters, scatter to relate two measures and a donut for
parts of one total. Give the chart a heading and state the finding in the
description.

```html
<ki-chart id="runs" type="bar" heading="Agent runs per day"
  description="Thursday had the most runs." highlight="Thu"></ki-chart>
<script type="module">
  const chart = document.querySelector('#runs');
  chart.data = { rows: [{ day: 'Wed', runs: 1580 }, { day: 'Thu', runs: 2104 }] };
  chart.x = { field: 'day', type: 'ordinal' };
  chart.y = { field: 'runs', type: 'quantitative' };
  chart.addEventListener('ki-select', ({ detail }) => console.log(detail.datum));
</script>
```

With a trusted host dataset, set `chart.data = { source: 'daily-runs' }` and
assign `chart.resolveSource = (name) => datasets.get(name)`. The callback
returns rows synchronously. Replace the callback or the data to refresh.

For groups, provide `color: { field: 'team' }`. Use `stacked` for totals and
`orientation="horizontal"` for long category labels. Set `y.aggregate` to
`sum`, `mean`, `count`, `min` or `max` to combine rows by x and series. In
scatter, an aggregate on quantitative x combines x values for the same y
and series. Supply `y.zero = false` for a tighter line or scatter scale.

Scatter expects two quantitative channels. Bind `size` to a numeric field
for dot area and `label` to the item name. Set `size.format` to format the
size in the tooltip and table. By default, size values use localized exact
numbers. Use up to three series.
Donut expects a category and a positive measure. Values beyond five parts
are combined with the localized Other category. Set `center-label` to
caption the computed total. The legend shows each slice's value and share.

Use the document language to localize numbers and dates. Channels accept a
closed subset of the options from `ki-format-number` and `ki-format-date`.
Use `title` in a channel to set its visible label. Read exact values with
View data. Arrow keys, Home and End inspect the plot, Escape dismisses the
tooltip, and Enter activates the current datum. When a band spans several
series, activation returns its first series and inspection shows every value
in the band.

Gold, the fifth categorical color, measures 2.8:1 against white and 2.51:1 on the Material 3 light card. Every value
is available in the table.

Strict tool schemas use JSON text for inline rows. Named sources and channel
objects retain their declared fields. Normalize null option placeholders
before validating a strict emission.

For a heatmap, use a categorical row channel and a quantitative color
channel. Include zero as a measured value and omit data for empty cells.

```js
Object.assign(chart, {
  type: 'heatmap',
  x: { field: 'day', type: 'ordinal' },
  y: { field: 'team', type: 'nominal' },
  color: { field: 'runs', type: 'quantitative' },
  data: { rows: [
    { day: 'Wed', team: 'API', runs: 0 },
    { day: 'Thu', team: 'API', runs: 12 },
    { day: 'Thu', team: 'Search', runs: 8 },
  ] },
});
```

For a tracker, use the same row and column channels with
`color: { field: 'state' }`. Declare `statuses`, for example
`{ up: { label: 'Operational', tone: 'success' } }`. A row can
also carry a short summary selected by the `summary` field.

For a bar list, use a category in `x` and a quantity in `y`. Add
`hrefField: { field: 'url' }` to turn destinations in the dataset into
links. In catalog specs use `'href-field'`. The host's URL policy
applies to each destination.

## Advanced plots

Each plot has its own set of channels and options. Assign structured values
as element properties or pass them in the guarded catalog props.

| Type | Input and options |
| --- | --- |
| `funnel` | Ordinal or nominal x stages and nonnegative quantitative y amounts. The first occurrence orders the stages. `highlight` emphasizes a stage. View data includes the share of the first stage, conversion from the previous stage and drop-off. |
| `histogram` | Raw quantitative x measurements. Set `bins` (1–100, default 10) or `bin-width`. A fixed `domain` is an increasing pair of endpoints. Each interval includes its lower bound and the last includes its upper bound. Up to eight `markers` annotate reference values and appear in View data. |
| `combo` | Category x, quantitative y and `line: { field, label }`. Both marks inherit the y unit and use the same zero-based scale. A missing line value leaves a gap. Repeated observations of the line field in a category are averaged. |
| `radar` | Category x names scores and `color.field` identifies two or three items. Supply five to eight complete quantitative y scores per item and list each score name once in `axes`, in display order. The range is zero to `max`, which defaults to 100. |
| `sankey` | Up to 64 `nodes` with `id`, `label` and integer `column`, and up to 200 positive `links` with `source`, `target` and `value`. Links flow to later columns. `highlight` names a node by ID or label. The keyboard reaches both nodes and links. |

```js
Object.assign(chart, {
  type: 'histogram',
  heading: 'Response times',
  description: 'Half of the responses took between 20 and 30 milliseconds.',
  data: { rows: [0, 10, 20, 30].map((ms) => ({ ms })) },
  x: { field: 'ms', type: 'quantitative' },
  binWidth: 10,
  domain: [0, 30],
  markers: [{ label: 'Median', value: 15 }],
});
```
