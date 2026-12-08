---
'@kimen/elements': patch
'@kimen/react-native': patch
---

- `maxlength-error-text` on `ki-textarea` replaces `{max}` with the maximum, on web and React Native.
- `ki-textarea` documents that its built-in validation messages exist in English and Spanish only. Every other page language gets English: set `maxlength-error-text` for it.
