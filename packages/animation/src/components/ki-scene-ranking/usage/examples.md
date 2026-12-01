# Ranking

Show a scoreboard, an update and the resulting order. Use Versus for two options compared by criteria or Part and whole for shares of a total.

Supply 2–5 row labels and four captions. Provide one whole, nonnegative score per row in both `values.before` and `values.after`. The order is descending with ties in input order.

```html
<ki-scene-ranking autoplay="false">
  <script type="application/json">
    {
      "type": "ranking",
      "data": {
        "rows": [
          "North",
          "East",
          "West",
          "South",
          "Center"
        ],
        "note": "Sample data",
        "values": {
          "before": [
            42,
            38,
            33,
            30,
            25
          ],
          "after": [
            45,
            41,
            33,
            48,
            34
          ]
        }
      },
      "say": [
        "Five teams, ranked by points.",
        "A round goes by and the values change...",
        "...and the table reorders.",
        "South climbs from fourth to first."
      ]
    }
  </script>
</ki-scene-ranking>
```
