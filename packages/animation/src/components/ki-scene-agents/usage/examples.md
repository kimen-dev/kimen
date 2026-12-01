# Agent simulation

Pick this scene to explain how a pattern emerges from many local interactions. Use Exponential for a known compound formula or Timeline for dated events.

Label the curve and the healthy, infected and recovered states in that order. The model animates fifty agents. A source note is optional. Supply four narration cues.

```json
{
  "type": "agents",
  "data": {
    "chart": "Infected at once",
    "legend": [
      "Healthy",
      "Infected",
      "Recovered"
    ],
    "note": "Sample simulation"
  },
  "say": [
    "Fifty people move at random.",
    "One gets infected...",
    "...every contact passes it on and the curve shoots up...",
    "...until few people are left to infect."
  ]
}
```
