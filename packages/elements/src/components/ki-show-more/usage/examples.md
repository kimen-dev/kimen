# Using ki-show-more

Use the default slot for prose or literal code. For code, `all-lines-label` accepts the `{count}` placeholder. The control appears when the output is longer than the preview. Expansion is immediate and preserves keyboard focus. Keep interactive content and essential instructions outside the preview.

```html
<ki-show-more lines="3">The billing rollout is complete. All three regions are serving the new release. The smoke checks passed and the support team has the updated runbook. The release report contains timestamps, owners and the rollback procedure.</ki-show-more>
```

Wide code scrolls horizontally in the collapsed preview. Name that keyboard-focusable region with `code-preview-label`.
