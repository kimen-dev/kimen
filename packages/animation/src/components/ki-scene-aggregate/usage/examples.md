# Aggregate

Pick Aggregate when the mean is the answer. Use Distribution when the spread or outliers matter more than the center.

Supply two to eight finite values and five captions. Include {n} in the result text so the player can substitute the localized mean.

```json
{
  "type": "aggregate",
  "data": {
    "label": "mean",
    "result": "Mean = {n}",
    "values": [
      7,
      3,
      6,
      2,
      8,
      4,
      5,
      5
    ]
  },
  "say": [
    "Eight values.",
    "The mean is the height where they balance.",
    "Each value leaves its distance to the mean...",
    "...those above and below cancel out...",
    "...and a single number is left: 5."
  ]
}
```
