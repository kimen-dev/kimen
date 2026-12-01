# States

Explain two to six main states and a named exit. Give each adjacent pair one event and name the exit event. Use an introduction, transition captions and a recap. With six main states, the last two transitions share one caption.

Use Process for steps in a fixed sequence or Flow for branching decisions.

```json
{
  "type": "states",
  "data": {
    "states": [
      "Created",
      "Paid",
      "Shipped",
      "Delivered"
    ],
    "exit": "Canceled",
    "events": [
      "pay",
      "ship",
      "deliver"
    ],
    "exitEvent": "cancel"
  },
  "say": [
    "An order goes through several states.",
    "On payment, it moves from Created to Paid.",
    "Leaving the warehouse, to Shipped.",
    "And on arrival, to Delivered.",
    "Only one state is active at a time."
  ]
}
```
