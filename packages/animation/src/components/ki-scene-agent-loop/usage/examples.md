# Agent loop

Show one request, a tool call, its result and the answer based on that result. Use Token by token for generation and Exchange for a conversation between two parties.

Supply both actor labels, both direction verbs in call and return order, the two payloads, and four narration lines.

```json
{
  "type": "agent-loop",
  "data": {
    "ask": "What's the weather in Madrid tomorrow?",
    "model": "Model",
    "tool": "Tool",
    "callTitle": "Tool call",
    "call": "weather(\"Madrid\", \"tomorrow\")",
    "resultTitle": "Result",
    "result": "{ \"max\":  18, \"sky\":  \"clear\" }",
    "answer": "Tomorrow, 18 °C and clear in Madrid.",
    "verbs": [
      "calls",
      "returns"
    ],
    "note": "Example"
  },
  "say": [
    "You ask the agent for something.",
    "The model decides it needs a fact and calls a tool.",
    "The tool returns the result...",
    "...and the model answers with it."
  ]
}
```
