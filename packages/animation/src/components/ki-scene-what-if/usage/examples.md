# What if

Show how doubling an input crosses a limit, then show what happens after an intervention. Choose Trend for measured history, or Cause and effect for a qualitative chain.

Supply three tick labels, two output panels, and four narration lines. Each panel takes a numeric value from 0 to 100 with up to two decimal places and an unsigned integer limit label such as “limit 80%”. The first value starts at half, rounded to hundredths, then doubles above its limit. The second value ends below its own limit.

```js
import { defineCustomElement } from '@kimen/animation/ki-scene-what-if';
defineCustomElement();
```

```html
<ki-scene-what-if autoplay="false" motion="reduced">
  <script type="application/json">
    {
      "type": "what-if",
      "data": {
        "input": "Traffic",
        "ticks": [
          "×1",
          "×2",
          "×3"
        ],
        "outputs": [
          {
            "label": "CPU use with 2 servers",
            "limit": "limit 80%",
            "value": 90
          },
          {
            "label": "With 3 servers",
            "limit": "limit 80%",
            "value": 60
          }
        ],
        "note": "Sample data"
      },
      "say": [
        "A simple model: traffic sets CPU use.",
        "If traffic doubles...",
        "...use goes over the limit.",
        "With one more server, it is back to 60%."
      ]
    }
  </script>
</ki-scene-what-if>
```
