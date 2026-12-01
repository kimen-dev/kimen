# Stack of layers

Use Stack to show layers that depend on the ones below. Pick Network for unordered peers or Process to explain a sequence in time.

List two to six layers from top to bottom. Give each layer a name and optionally a note. Supply four captions for the pile, separation, descent and return.

```json
{
  "type": "stack",
  "data": {
    "layers": [
      {
        "label": "Interface",
        "note": "What you see"
      },
      {
        "label": "State",
        "note": "What it remembers"
      },
      {
        "label": "Services",
        "note": "The logic"
      },
      {
        "label": "API",
        "note": "The contract"
      },
      {
        "label": "Database",
        "note": "What it stores"
      }
    ]
  },
  "say": [
    "An app is organized in layers.",
    "Pulled apart, each one shows what it does.",
    "A request goes down, layer by layer...",
    "...and the response comes back up the same way."
  ]
}
```
