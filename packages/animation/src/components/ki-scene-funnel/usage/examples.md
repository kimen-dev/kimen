# Funnel

Show two to six successive counts and where the largest absolute drop occurs. Use Part–whole for unordered shares, or Flow volume when branches split and join.

Use nonnegative counts in descending or equal order. Supply one formatted drop between adjacent stages and a closing narration line. At six stages, describe the last two in one line.

```json
{
  "type": "funnel",
  "data": {
    "stages": [
      {
        "label": "Visits",
        "value": 10000
      },
      {
        "label": "Sign-ups",
        "value": 2400
      },
      {
        "label": "Active",
        "value": 900
      },
      {
        "label": "Paying",
        "value": 180
      }
    ],
    "drops": [
      "−76%",
      "−63%",
      "−80%"
    ],
    "note": "Sample data"
  },
  "say": [
    "Ten thousand visits come in at the top.",
    "2,400 sign up...",
    "...900 become active...",
    "...and 180 pay.",
    "The biggest loss, in people, is the first step."
  ]
}
```

The closing step brackets the two stages with the largest absolute drop. The
stage description names the pair and reads the supplied drop label.
Fractional stage values keep their precision in the held frame.
