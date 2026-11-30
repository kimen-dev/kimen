# Using ki-source

Declare a source directly inside the default slot of `ki-sources`.

```html
<ki-sources open>
  <ki-source id="methods" href="/methods" title="Study design" snippet="How the study ran."></ki-source>
</ki-sources>
```

Use a unique identifier in the current document or shadow root. In a
guarded spec, use the `source-id` prop instead of the native `id`. The
disclosure displays the hostname from the resolved URL.

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Use a direct anchor in the default slot, with visible text or an accessible label and an HTTP(S) or relative destination. `id` (or `source-id`) still identifies the source for citations. The anchor supplies the name and destination in place of the source’s `title` and `href`. The attribute form links after registration.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-sources open>
  <ki-source id="study" snippet="Methods and results">
    <a href="https://example.org/study">Study report</a>
  </ki-source>
</ki-sources>
```
