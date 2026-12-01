# Map

Use Map to place names on a schematic and follow the route between the final two. Pick Network for relationships where positions carry no meaning, or a geospatial map for exact positions.

List two to six names in order and optionally supply a source note. Positions and sizes are schematic. Use four captions for the overview, marks, zoom and route.

```json
{
  "type": "map",
  "data": {
    "places": [
      "North",
      "Center",
      "South"
    ],
    "note": "Sample data"
  },
  "say": [
    "Three sites on a map.",
    "Each dot is sized by its order volume.",
    "The camera moves in on the route that matters...",
    "...and the shipment travels from Center to South."
  ]
}
```
