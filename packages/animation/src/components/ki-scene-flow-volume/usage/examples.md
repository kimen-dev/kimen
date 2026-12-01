# Flow of amounts

Show how amounts from multiple sources split and combine at destinations. Choose Funnel for ordered losses, or Part of a whole for shares of a single total.

Supply 2–6 sources, 2–6 destinations, and four narration lines. End each label with a space and an unsigned, ungrouped positive integer amount. If a long label is shortened, its localized amount stays visible. Supply `links` as a matrix with one row per source and one column per destination. Row and column sums match the labels. The worked example’s ordered totals also accept the demonstrated allocation without `links`. The last beat highlights the first destination.

```js
import { defineCustomElement } from '@kimen/animation/ki-scene-flow-volume';
defineCustomElement();
```

```html
<ki-scene-flow-volume autoplay="false" motion="reduced">
  <script type="application/json">
    {
      "type": "flow-volume",
      "data": {
        "sources": [
          "Search 500",
          "Social 300",
          "Direct 200"
        ],
        "outcomes": [
          "Purchase 120",
          "Leave 880"
        ],
        "note": "Sample data"
      },
      "say": [
        "A thousand visits arrive by three paths.",
        "Each band carries its amount: thickness is the number.",
        "Most leave: 880 of 1,000.",
        "Only 120 buy, mostly arriving from search."
      ]
    }
  </script>
</ki-scene-flow-volume>
```
