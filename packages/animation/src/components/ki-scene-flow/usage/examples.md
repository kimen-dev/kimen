# Flow with decisions

Show a yes/no decision, a correction that returns to the start, and two to six steps on the yes path. Use Process for a straight sequence, or States for a system with several possible states.

Supply four narration lines for the overview, decision, return, and yes path.

```json
{
  "type": "flow",
  "data": {
    "start": "Open PR",
    "decision": "Tests?",
    "yes": [
      "Review",
      "Merge"
    ],
    "fix": "Fix",
    "yesLabel": "yes",
    "noLabel": "no"
  },
  "say": [
    "A flow with one decision.",
    "The pull request reaches the decision: do the tests pass?",
    "If not, it gets fixed and starts again.",
    "When they pass, it goes to review and gets merged."
  ]
}
```
