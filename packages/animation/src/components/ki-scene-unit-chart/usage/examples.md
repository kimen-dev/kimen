# Unit chart

Pick Unit chart when viewers should count individual units. Use Key figure for a large total and Part-whole for shares that do not represent individual units.

Set total to an integer from 2 to 40 and markedCount to an integer from 1 to total minus one. Supply a label for each group and four captions.

```json
{
  "type": "unit-chart",
  "data": {
    "marked": "10 of 40",
    "rest": "30",
    "total": 40,
    "markedCount": 10
  },
  "say": [
    "Picture 40 people.",
    "One in four picks option A.",
    "Grouped, they count at a glance: 10.",
    "Repeating equal units, instead of growing one, lets you count them."
  ]
}
```
