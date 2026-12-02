# Cause and effect

Show two to six causes, the sign of each link, and the feedback that closes the loop. Use Process for steps without a causal claim, or Cycle for stages that repeat.

Use `+` or `−` on each link, and `R` or `B` with a descriptive loop label. Supply four narration lines for the overview, the chain, the result, and the feedback.

```json
{
  "type": "causal-chain",
  "data": {
    "causes": [
      "More users",
      "More requests",
      "Full queue",
      "More latency"
    ],
    "links": [
      "+",
      "+",
      "+"
    ],
    "feedback": "Retries",
    "loop": "R",
    "loopLabel": "reinforcing"
  },
  "say": [
    "A chain of causes.",
    "More users make more requests, which fill the queue...",
    "...and latency goes up.",
    "If users retry, the effect feeds itself: it is a loop."
  ]
}
```
