# Using ki-tour-step

Place this element directly in `ki-tour`. Set `for` to an element ID in the same tree and write a short `heading`. The default slot supplies plain text instructions. The parent presents the step and the spotlight.

```html
<ki-button id="tour-import" size="sm" type="button">Import</ki-button>
<ki-tour open>
  <ki-tour-step for="tour-import" heading="Import data">Choose a CSV.</ki-tour-step>
</ki-tour>
```
