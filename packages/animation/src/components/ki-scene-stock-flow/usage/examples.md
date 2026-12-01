# Stock and flow

Show a stock rising when inflow exceeds outflow, then draining after the rates reverse. Choose Process for an ordered path, or Big number for a single amount.

Supply three rate labels with one unsigned, ungrouped integer each and the same unit, a level label containing `{n}`, and three narration lines. The level number stays visible when its label is shortened. The initial outflow is below the inflow and the changed outflow is above it.

```js
import { defineCustomElement } from '@kimen/animation/ki-scene-stock-flow';
defineCustomElement();
```

```html
<ki-scene-stock-flow autoplay="false" motion="reduced">
  <script type="application/json">
    {
      "type": "stock-flow",
      "data": {
        "inflow": "In: 10 a minute",
        "outflow": "Out: 6 a minute",
        "outflowAfter": "Out: 14 a minute",
        "level": "In queue: {n}"
      },
      "say": [
        "A queue is a stock: requests come in and leave served.",
        "If more come in than go out, the queue grows.",
        "With more capacity going out, it drains."
      ]
    }
  </script>
</ki-scene-stock-flow>
```
