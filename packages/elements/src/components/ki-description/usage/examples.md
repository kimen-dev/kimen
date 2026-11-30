# Using ki-description

Use `name` for the field name. Slot the value as text or rich content. The parent supplies the native term and definition, in the order you author them.

```html
<ki-description-list layout="rows" label="Deployment">
  <ki-description name="Service">Billing API</ki-description>
  <ki-description name="Status"><ki-badge size="sm" tone="success">Passed</ki-badge></ki-description>
  <ki-description name="Commit"><code>9f3c2e1</code><ki-copy-button size="xs" variant="quaternary" value="9f3c2e1" label="Copy commit"></ki-copy-button></ki-description>
</ki-description-list>
```
