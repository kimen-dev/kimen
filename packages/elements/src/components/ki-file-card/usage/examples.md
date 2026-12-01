# Using ki-file-card

Show the name, type, size and upload state of an attachment.

Give the card its original file name and size in bytes. Use `state="uploading"` with a known percentage, or leave progress unset while it is indeterminate. Use `error-label` for the application’s failure message. The `ki-file-action` event asks the application to remove or download the file.

```html
<ki-file-card name="q3-runs.csv" type="CSV" size="1468006" action="remove"></ki-file-card>
```
