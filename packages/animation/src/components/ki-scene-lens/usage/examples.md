# Lens

Use Lens to single out a detail in a dense field while maintaining context. For a few distinct objects, highlight the object directly. Pick Anatomy for a detailed explanation of the object itself.

Give the finding a title and optionally supply a source note. The schematic has 240 marks. Supply four captions for the field, magnification, sweep and finding.

```json
{
  "type": "lens",
  "data": {
    "finding": "Error 500",
    "note": "Sample data"
  },
  "say": [
    "240 requests at a glance: each square is one.",
    "The lens magnifies one area without losing the rest.",
    "As it sweeps, it finds the one that failed...",
    "...one 500 error among them all."
  ]
}
```
