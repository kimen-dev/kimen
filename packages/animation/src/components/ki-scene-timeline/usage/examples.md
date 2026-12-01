# Timeline

Place two to six events on an axis with two to six year ticks. List each group in increasing year order and name the era. Use three captions for two or three events and four for four to six events.

The era begins at the penultimate event. If labels need extra room, leaders connect crowded tick labels and the era label to their positions.

Use Process for steps without dates or Trend to illustrate a value over time.

```json
{
  "type": "timeline",
  "data": {
    "ticks": [
      "1990",
      "2000",
      "2010"
    ],
    "era": "Mobile web",
    "events": [
      {
        "year": "1991",
        "label": "First website"
      },
      {
        "year": "1995",
        "label": "JavaScript"
      },
      {
        "year": "2005",
        "label": "Ajax"
      },
      {
        "year": "2007",
        "label": "iPhone"
      },
      {
        "year": "2014",
        "label": "HTML5"
      }
    ]
  },
  "say": [
    "A timeline: the playhead moves year by year.",
    "1991: the first website. 1995: JavaScript arrives.",
    "2005: Ajax. 2007: the iPhone opens the mobile web.",
    "2014: HTML5 becomes a W3C recommendation."
  ]
}
```
