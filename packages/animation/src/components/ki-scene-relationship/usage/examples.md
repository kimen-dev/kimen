# Relationship

Pick Relationship for paired measurements with a trend, a shift and an exception. Use Distribution for one measure or Trend when time is the horizontal measure.

Supply two to ten baseline points plus one designated outlier. Normalize both measures to 0–1. Supply the common vertical shift on that scale, from −1 to 1, and four captions.

```json
{
  "type": "relationship",
  "data": {
    "x": "Size",
    "y": "Cost",
    "outlier": "Off the trend",
    "note": "Sample data",
    "points": [
      {
        "x": 0.041666666666666664,
        "y": 0.08181818181818182
      },
      {
        "x": 0.125,
        "y": 0.13636363636363635
      },
      {
        "x": 0.21875,
        "y": 0.2
      },
      {
        "x": 0.3125,
        "y": 0.2909090909090909
      },
      {
        "x": 0.3958333333333333,
        "y": 0.3409090909090909
      },
      {
        "x": 0.5,
        "y": 0.41818181818181815
      },
      {
        "x": 0.5833333333333334,
        "y": 0.5272727272727272
      },
      {
        "x": 0.6875,
        "y": 0.5818181818181818
      },
      {
        "x": 0.7916666666666666,
        "y": 0.6818181818181818
      },
      {
        "x": 0.9375,
        "y": 0.7818181818181819
      }
    ],
    "outlierPoint": {
      "x": 0.4375,
      "y": 0.7727272727272727
    },
    "shift": -0.18181818181818182
  },
  "say": [
    "Each dot is a model: size across, cost up.",
    "The trend: the bigger, the costlier.",
    "A year later, they all get cheaper.",
    "This one breaks the trend: it costs a lot for its size."
  ]
}
```
