# Anatomy

Use Anatomy to name the visible regions of an object. Pick Process for an ordered sequence or Stack for dependency layers.

Supply four region names, two chip labels and two to six lines in each code region. Include an opening, four callouts and a closing caption.

```json
{
  "type": "anatomy",
  "data": {
    "parts": [
      "Method",
      "Path",
      "Headers",
      "Body"
    ],
    "chips": [
      "POST",
      "/api/orders"
    ],
    "block": [
      "Authorization: Bearer …",
      "Content-Type: json"
    ],
    "body": [
      "{",
      "\"product\":  42, ",
      "\"quantity\":  2",
      "}"
    ]
  },
  "say": [
    "An HTTP request has four parts.",
    "The method says what you want to do.",
    "The path, which resource it acts on.",
    "Headers carry context: who you are and how you talk.",
    "The body carries the data.",
    "Together they make the whole request."
  ]
}
```
