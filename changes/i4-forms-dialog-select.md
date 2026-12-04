---
'@kimen/elements': patch
---

- `ki-input` activates the form's first owned submit button on Enter and respects disabled defaults.
- `ki-select` exposes its collapsed accessibility state before notifying listeners of a selection change.
- `ki-select` resolves an explicitly assigned empty value to its matching option, including when options arrive later.
- `ki-dialog` makes newly added footer actions available before modal focus starts and skips hidden or inert actions in the Tab cycle.
- The dialog documentation shows how to associate a footer submit button with a form in the body.
