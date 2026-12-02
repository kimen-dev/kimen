# Cycle

Show two to six stages around a clockwise ring and a metric that improves over two laps. Use Process for a sequence that ends, or Cause and Effect for a feedback loop between causes.

Supply four narration lines, a final percentage in percent points, and a lap label with the `{n}` placeholder.

```json
{
  "type": "cycle",
  "data": {
    "stages": [
      "Data",
      "Train",
      "Evaluate",
      "Adjust"
    ],
    "metric": "Accuracy",
    "value": 87,
    "lap": "Lap {n}",
    "note": "Sample data"
  },
  "say": [
    "Four stages in a ring.",
    "The model goes round once...",
    "...and again; each lap improves the result.",
    "The cycle repeats until the result is good enough."
  ]
}
```
