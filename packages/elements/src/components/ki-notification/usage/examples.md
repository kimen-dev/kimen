# Using ki-notification

Place this element directly in `ki-notification-center` with a stable `value` and a visible `heading`. Add plain text context in the default slot. Use `icon-name` for a registered glyph. Use `group`, `mention` and `read` to classify the row, and `action-label` to add one action that reports `open` with the notification ID.

```html
<ki-notification-center open>
  <ki-notification value="deployment" heading="Deploy failed" group="Today" time="4 min ago" action-label="View logs">Search index</ki-notification>
</ki-notification-center>
```
