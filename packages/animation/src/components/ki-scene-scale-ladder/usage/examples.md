# Scale ladder

Pick Scale ladder for a series of sizes several orders of magnitude apart. Use Versus for two sizes of the same order and Key figure for a single figure.

Order two to six rungs from smallest to largest, with one caption per rung. Use a tenfold increase per rung. The illustration field is optional. Its values are person, house, field, neighborhood and city.

```json
{
  "type": "scale-ladder",
  "data": {
    "rungs": [
      {
        "size": "1 m",
        "label": "A person",
        "illustration": "person"
      },
      {
        "size": "10 m",
        "label": "A house",
        "illustration": "house"
      },
      {
        "size": "100 m",
        "label": "A football field",
        "illustration": "field"
      },
      {
        "size": "1 km",
        "label": "A neighborhood",
        "illustration": "neighborhood"
      },
      {
        "size": "10 km",
        "label": "A city",
        "illustration": "city"
      }
    ]
  },
  "say": [
    "A person: one meter.",
    "A house: ten meters.",
    "A football field: a hundred meters.",
    "A neighborhood: one kilometer.",
    "A city: ten kilometers. Each jump multiplies by ten."
  ]
}
```
