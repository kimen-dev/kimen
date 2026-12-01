# Distribution

Pick Distribution to explain the spread of one measurement. Use Aggregate for a single mean or Relationship for paired measurements.

Supply 2 to 30 samples normalized to 0–1, 2 to 8 equal bins and 2 to 6 evenly spaced labels covering that interval. The last bin includes 1. Supply four captions. The outlier callout labels the largest observation.

```json
{
  "type": "distribution",
  "data": {
    "axis": [
      "0",
      "200",
      "400",
      "600",
      "800 ms"
    ],
    "outlier": "Outlier: 750 ms",
    "note": "Sample data",
    "binCount": 8,
    "samples": [
      0.0625,
      0.1875,
      0.3125,
      0.4375,
      0.6875,
      0.1875,
      0.3125,
      0.4375,
      0.5625,
      0.1875,
      0.3125,
      0.3125,
      0.4375,
      0.0625,
      0.1875,
      0.3125,
      0.4375,
      0.9375,
      0.1875,
      0.3125,
      0.4375,
      0.5625,
      0.1875,
      0.3125,
      0.3125,
      0.5625,
      0.0625,
      0.1875,
      0.3125,
      0.4375
    ]
  },
  "say": [
    "Each dot is one API request.",
    "Each falls into its time bin and stacks up.",
    "Most take between 100 and 300 ms.",
    "And one takes 750 ms: the outlier."
  ]
}
```
