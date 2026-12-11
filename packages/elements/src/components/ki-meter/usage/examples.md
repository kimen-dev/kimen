# Meter examples

```html
<ki-meter label="Storage" value="72" max="100" unit="GB"></ki-meter>

<ki-meter label="Response time" variant="bullet" value="380" max="800"
  target="450" bands="450,600" unit="ms"></ki-meter>

<ki-meter label="Eval score" variant="gauge" value="88" max="100"
  target="85" tone="success" status="Above target"></ki-meter>
```

Set thresholds as a property to update the status with the measurement.

```js
meter.thresholds = [
  { at: 90, tone: 'warning', status: 'Near the monthly limit' },
  { at: 100, tone: 'danger', status: 'Limit reached' },
];
```

The catalog accepts the same closed threshold records and requires the label
and value. Use `target-label` to localize the target caption.

## Flat bars

The bar keeps round ends and a hairline outline by default. For a flat track
with square or lightly rounded ends, set the component tokens on the meter or
an ancestor.

```css
ki-meter {
  --ki-meter-track-radius: 2px;
  --ki-meter-indicator-radius: 2px;
  --ki-meter-track-edge-width: 0px;
  --ki-meter-track-size: 6px;
  --ki-meter-track-color: var(--ki-surface-s3);
}
```

`--ki-meter-track-radius` and `--ki-meter-indicator-radius` default to the
shared linear progress radius. `--ki-meter-track-edge-width` defaults to the
data hairline. Zero removes the outline. Keep the track against its
background at three to one.
