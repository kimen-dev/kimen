---
'@kimen/elements': patch
---

`ki-color-picker` now behaves like `<input type="color">`: it dispatches `input` while the colour area or a slider is dragged, at most once per frame, and each time the field holds a valid colour, with `value` already updated. `change` and `ki-change` follow only when the person confirms the colour. Before, `input` fired once together with `change`, so listeners that waited for `input` to commit a colour should listen for `change` or `ki-change` instead.
