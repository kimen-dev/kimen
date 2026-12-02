# Trend

Illustrate a series over time, a named change, and the gap to the earlier trend. Name the axes, the event and the gap. The scene uses a fixed illustrative curve with four captions.

Use Slope for two observations or Timeline for dated events without values.

```json
{
  "type": "trend",
  "data": {
    "x": "Weeks",
    "y": "Users",
    "event": "New version",
    "gap": "Effect",
    "note": "Sample data"
  },
  "say": [
    "Active users, week by week.",
    "In week 5 the new version ships...",
    "...and the curve changes slope.",
    "The gap to the old trend is the launch's effect."
  ]
}
```
