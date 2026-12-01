# Part and whole

Explain how two to five shares make up one total. Use positive percentages that add to 100%. Supply four captions for the whole, the split, the second share and the reunion.

Use Anatomy for parts without quantities or Waterfall for changes between totals. Combine smaller shares into one group when there are more than five.

```json
{
  "type": "part-whole",
  "data": {
    "parts": [
      {
        "label": "Network",
        "share": "40%"
      },
      {
        "label": "Scripts",
        "share": "35%"
      },
      {
        "label": "Render",
        "share": "15%"
      },
      {
        "label": "Images",
        "share": "10%"
      }
    ],
    "total": "Total load: 2.0 s",
    "check": "The four parts add up to 100%",
    "note": "Sample data"
  },
  "say": [
    "A page's total load time, whole.",
    "It splits into its parts.",
    "Scripts take more than a third.",
    "And together they add back up to the total."
  ]
}
```
