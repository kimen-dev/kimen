# Ranking

Show a scoreboard, an update and the resulting order. Use Versus for two options compared by criteria or Part and whole for shares of a total.

Supply 2–5 row labels and four captions. For actual scores, provide `values.before` and `values.after` with one whole, nonnegative score per row in each. The order is descending with ties in input order. The label-only example uses illustrative scores.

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
        "note": "Sample data"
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
