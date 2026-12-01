# UI walkthrough

Pick this scene for an illustrative interface interaction. Use screen footage for an exact recording or Process for a procedure without an interface.

Provide three menu labels, two screen headings, the setting and the confirmation. The cursor opens the third menu entry and toggles the setting on the second screen. Supply four narration cues.

```json
{
  "type": "ui-walkthrough",
  "data": {
    "menu": [
      "Home",
      "Projects",
      "Settings"
    ],
    "screens": [
      "Home",
      "Settings"
    ],
    "setting": "Dark mode",
    "done": "On"
  },
  "say": [
    "An app: we want to turn on dark mode.",
    "First, open Settings.",
    "Then, flip the switch.",
    "Done: dark mode is on."
  ]
}
```
