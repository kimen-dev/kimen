# Cutaway

Use Cutaway to open an object and reveal its hidden structure. Pick Anatomy for visible parts or Stack for layers that carry a request.

Supply the outside name, face label, two to six inner entries ordered outermost first with the value last, and one side block. Supply four captions.

```json
{
  "type": "cutaway",
  "data": {
    "outside": "<ki-button>",
    "face": "Save",
    "inner": [
      "#shadow-root",
      "<button part=\"base\">",
      "<slot>",
      "Save"
    ],
    "side": "<style>"
  },
  "say": [
    "From outside, a button: Save.",
    "Cut the casing open and what you cannot see appears.",
    "The shadow root keeps its styles apart from the page.",
    "The slot takes your text, and part lets you style it from outside."
  ]
}
```
