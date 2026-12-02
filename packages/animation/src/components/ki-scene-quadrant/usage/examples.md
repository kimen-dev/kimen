# 2×2 matrix

Place items into four groups defined by two axes. Use Ranking for a single criterion or Relationship for exact numeric positions.

Supply four quadrant names in reading order, 2–6 item labels and four captions. Provide one `placements` index per item to choose the quadrant. The indexes 0, 1, 2 and 3 mean top left, top right, bottom left and bottom right.

```html
<ki-scene-quadrant autoplay="false">
  <script type="application/json">
    {
      "type": "quadrant",
      "data": {
        "x": "Effort",
        "y": "Impact",
        "quadrants": [
          "Quick wins",
          "Big bets",
          "Fill-ins",
          "Avoid"
        ],
        "items": [
          "Cache",
          "Shortcuts",
          "Redesign",
          "Migration",
          "Icons",
          "Rewrite it all"
        ],
        "placements": [
          0,
          0,
          1,
          1,
          2,
          3
        ]
      },
      "say": [
        "Two axes: effort and impact.",
        "Four quadrants, four decisions.",
        "Each task lands in its place.",
        "Start top left: high impact, low effort."
      ]
    }
  </script>
</ki-scene-quadrant>
```
