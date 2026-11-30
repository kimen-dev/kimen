# ki-writing-assistant

Review suggestions and revisit accepted drafts alongside an editor.

```html
<ki-textarea id="release-summary" label="Release summary" value="Charts and tables are ready."></ki-textarea>
<ki-writing-assistant for="release-summary" suggestion="The release includes charts and tables."></ki-writing-assistant>
```

```js
assistant.addEventListener('ki-writing-action', ({ detail }) => {
  void requestRewrite(detail.id, detail.value, detail.option).then((text) =>
    assistant.completeSuggestion(detail.requestId, text),
  );
});
```
