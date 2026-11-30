# Using ki-context-meter

Show the context window share and the sources using it.

Provide the used and maximum token counts and optional labelled segments. The warning appears at `warn-at`, expressed as a fraction. The breakdown is available from the keyboard. Set `compactable` to show the action and handle `ki-compact` in the application.

```html
<ki-context-meter used="128000" max="200000" segments='[{"label":"Files","value":52100},{"label":"Conversation","value":75900}]' compactable></ki-context-meter>
```
