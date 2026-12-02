# Before and after

Show what changed in a single subject across two states. Use Versus for different subjects or Trend for a series of measurements.

Supply the two state labels and the label of the subject that moves. Use three captions for the initial state, the change and its result.

```html
<ki-scene-before-after autoplay="false">
  <script type="application/json">
    {
      "type": "before-after",
      "data": {
        "before": "Before",
        "after": "After",
        "subject": "Buy"
      },
      "say": [
        "Before: the main button sits at the bottom, small.",
        "After: it moves up, grows and is the first thing you see.",
        "Everything else stays still, so the change shows on its own."
      ]
    }
  </script>
</ki-scene-before-after>
```
