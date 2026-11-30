# Using ki-checkpoint

Offer a named restore point between turns.

Set `restorable` and provide an identifier with `checkpoint-id`. Describe the effect with `consequence` and the optional `details` slot. Handle `ki-restore` in the application and set `result-label` when the outcome is known.

```html
<ki-checkpoint checkpoint-id="before-series" label="Before chart edits" time="14:02" restorable consequence="Edits after this point will be undone."></ki-checkpoint>
```
