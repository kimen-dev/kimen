# Call stack

Follow frames pushed by nested calls and the values carried back to their callers. Use Execution trace to show one function running and Tree for a static hierarchy.

Supply two to six code lines and two to six frames, root first. Give one return per non-root frame, deepest first, and four narration lines. Set `data.returnsLabel` in the scene spec to localize the return heading in scenes, explainers and exports. Omit the label to show the return values without a heading. On a standalone element, `returns-label` (or `returnsLabel` in JavaScript) overrides the scene label.

```json
{
  "type": "call-stack",
  "data": {
    "code": [
      "function factorial(n) {",
      "  if (n === 1) return 1",
      "  return n * factorial(n - 1)",
      "}"
    ],
    "frames": [
      "main()",
      "factorial(3)",
      "factorial(2)",
      "factorial(1)"
    ],
    "stackTitle": "Call stack",
    "returns": [
      "1",
      "2",
      "6"
    ],
    "result": "main gets 6"
  },
  "say": [
    "main calls factorial(3): a frame is pushed.",
    "factorial(3) needs factorial(2), which needs factorial(1).",
    "factorial(1) is the base case: it returns 1.",
    "Each return pops a frame and multiplies: 2, then 6."
  ]
}
```
