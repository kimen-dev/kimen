# Using ki-description-list

Name the list with the record heading. Add a direct `ki-description` for each field. Use compact density for a tighter list or columns to stack names above values. A value can include a link, status badge or copy control.

```html
<ki-description-list layout="rows" label="Deployment">
  <ki-description name="Service">Billing API</ki-description>
  <ki-description name="Status"><ki-badge size="sm" tone="success">Passed</ki-badge></ki-description>
  <ki-description name="Commit"><code>9f3c2e1</code><ki-copy-button size="xs" variant="quaternary" value="9f3c2e1" label="Copy commit"></ki-copy-button></ki-description>
</ki-description-list>
```
