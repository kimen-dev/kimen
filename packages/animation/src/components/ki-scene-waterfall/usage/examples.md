# Waterfall

Explain a starting total, one to four signed changes and an ending total. Supply a plus or minus sign for each change. The ending total equals the start plus the changes.

Use Part and whole for shares of one total or Trend to illustrate a series across many periods.

```json
{
  "type": "waterfall",
  "data": {
    "bars": [
      {
        "label": "January",
        "value": "100"
      },
      {
        "label": "New",
        "value": "+30"
      },
      {
        "label": "Churn",
        "value": "−15"
      },
      {
        "label": "Price",
        "value": "+10"
      },
      {
        "label": "Refunds",
        "value": "−5"
      },
      {
        "label": "February",
        "value": "120"
      }
    ],
    "note": "Sample data"
  },
  "say": [
    "January closes with 100 thousand in revenue.",
    "New customers add 30...",
    "...churn takes away 15...",
    "...the price rise adds 10 and refunds take away 5.",
    "February closes at 120: each bar explains part of the change."
  ]
}
```
