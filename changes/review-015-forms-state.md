---
'@kimen/elements': patch
'@kimen/react-native': patch
'@kimen/tokens': patch
---

- A disabled `ki-radio` label reads apart from an enabled one again. `ki-combobox`, `ki-date-picker`, `ki-file-upload` and `ki-code-input` take the disabled treatment of `ki-input`.
- `ki-combobox` search ignores accents. A free entry that differs only by accent is still offered.
- Deleting the text of a single `ki-combobox` and leaving the field, or pressing Enter, empties it.
- A `ki-checkbox` with its own `name` inside a `ki-checkbox-group` without one now submits it.
- A partial checkbox takes the ink of a checked one, and horizontal checkbox groups space their options wider than box to label.
- A readonly `ki-textarea` takes the fill of a readonly `ki-input`.
- Field labels share the ink of the `ki-input` label.
- `ki-combobox` and `ki-date-picker` errors carry the error symbol of the other fields.
- `ki-textarea` documents that its length error follows the language.
