# Code and formula

Show shared code fragments moving into a revised layout, then show what was added. Use Versus for independent snippets and Execution trace to follow running code.

Supply two to six original fragments, two to six additions, before and after tags, and four narration lines. In the five-fragment layout with three additions, the third original fragment moves into the new declaration.

```json
{
  "type": "code-morph",
  "data": {
    "before": "Before",
    "after": "After",
    "tokens": [
      "function finalPrice(p) {",
      "return p *",
      "1.21",
      ";",
      "}"
    ],
    "added": [
      "const VAT =",
      ";",
      "VAT"
    ]
  },
  "say": [
    "Before: the 1.21 is hidden inside the function.",
    "What is shared moves to its new place...",
    "...and the new part comes in: a named constant.",
    "Same result, easier to read and to change."
  ]
}
```
