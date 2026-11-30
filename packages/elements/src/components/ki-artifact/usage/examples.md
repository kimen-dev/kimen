# ki-artifact examples

Give the frame a heading and kind. Provide `srcdoc` for literal source, an HTTPS `src` for a sandboxed external preview, or use the preview slot for application-authored content. Respond to `ki-version-change` with the selected revision content. Handle `ki-copy`, `ki-download` and `ki-open` to integrate the controls with your application. The preview frame is titled and revision changes are announced.

## Preview

```html
<ki-artifact heading="Launch week" kind="html" version="3" versions="3" srcdoc="&lt;h1&gt;Launch week&lt;/h1&gt;"><p slot="preview">Five new components, one a day.</p></ki-artifact>
```

## Code

```html
<ki-artifact heading="Launch week" kind="html" view="code" srcdoc="&lt;h1&gt;Launch week&lt;/h1&gt;"></ki-artifact>
```

## Empty

```html
<ki-artifact heading="Report"></ki-artifact>
```
