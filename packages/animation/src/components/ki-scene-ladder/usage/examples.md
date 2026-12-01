# Ladder of abstraction

How does the case relate to the rule? From one concrete case up to many cases and the rule, and back down to a case that breaks it. Choose a different scene for one level only (term) or a measured spread (distribution).

Supply three rung names from most general to most concrete. Narration starts at the concrete case, climbs through the examples and the rule, and closes with the exception. The bars illustrate the relationship.

```json
{
  "type": "ladder",
  "data": {
    "rungs": [
      "Rule",
      "Many cases",
      "One case"
    ],
    "case": "120 ms",
    "rule": "300 ms",
    "exception": "410 ms"
  },
  "say": [
    "One case: this request took 120 ms.",
    "Many cases: every request in a minute.",
    "The rule: almost all take under 300 ms.",
    "And back to one case: this one took 410 ms. Worth a look."
  ]
}
```
