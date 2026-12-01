# Network

Follow a request through a dependency network and show how a failure spreads. Choose Tree for a hierarchy, or Process for a single ordered path.

Supply 2–6 labels and four narration lines. Put the entry first. At six nodes, the fifth fails and the sixth is the database branch. At smaller counts, the last node fails.

```js
import { defineCustomElement } from '@kimen/animation/ki-scene-network';
defineCustomElement();
```

```html
<ki-scene-network autoplay="false" motion="reduced">
  <script type="application/json">
    {
      "type": "network",
      "data": {
        "nodes": [
          "Gateway",
          "Users",
          "Orders",
          "Inventory",
          "Payments",
          "Database"
        ]
      },
      "say": [
        "Six connected services.",
        "A request comes in through the gateway and crosses the network.",
        "If Payments fails...",
        "...the failure spreads to whoever depends on it."
      ]
    }
  </script>
</ki-scene-network>
```
