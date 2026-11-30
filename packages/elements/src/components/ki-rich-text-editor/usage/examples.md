# Using ki-rich-text-editor

Collect a formatted draft and submit Markdown with the form.

```html
<form>
  <ki-rich-text-editor
    label="Release notes"
    name="notes"
    format="markdown"
    placeholder="Summarize the changes…"
    value="## Highlights"
    required
    maxlength="500"
    help-text="Use up to 500 characters."
  ></ki-rich-text-editor>
  <ki-button type="submit">Save draft</ki-button>
</form>
```

Set `format="html"` for sanitized HTML. Pass drafts to the `value` property
and read the property in an `input` listener for live preview. Listen for
`change` to save a draft when the writer leaves the editor.

```js
editor.addEventListener('input', () => {
  preview.srcText = editor.value; // The editor above uses Markdown.
});
```

To offer fewer actions, set `toolbar="bold italic | link | undo redo"`.
Supply a visible label even when you include a placeholder. Use `readonly`
when the draft should still submit and `disabled` to omit it from the form.
