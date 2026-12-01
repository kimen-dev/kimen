# Token by token

Show how two candidate distributions lead to two successive selections. Use Agent loop for an entire tool-assisted turn and Term for a definition.

Supply two to six unique tokens per round with percentage strings such as `"62%"`. Each list can total up to 100%, and its pick must occur in that list. Supply four narration lines. Include spaces in the tokens themselves when they belong in the completed text. Whitespace-only tokens appear with a visible space glyph.

```json
{
  "type": "token-stream",
  "data": {
    "prompt": "The sky is",
    "picked": [
      " blue",
      "."
    ],
    "first": [
      {
        "token": " blue",
        "p": "62%"
      },
      {
        "token": "gray",
        "p": "18%"
      },
      {
        "token": "clear",
        "p": "9%"
      },
      {
        "token": "cloudless",
        "p": "6%"
      }
    ],
    "second": [
      {
        "token": ".",
        "p": "41%"
      },
      {
        "token": ", ",
        "p": "27%"
      },
      {
        "token": "and",
        "p": "18%"
      },
      {
        "token": "today",
        "p": "7%"
      }
    ],
    "title": "Next token",
    "note": "Sample values"
  },
  "say": [
    "The model does not write sentences: it picks the next token.",
    "It works out the probability of each candidate...",
    "...picks one and adds it to the text.",
    "And repeats with the new text."
  ]
}
```
