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
