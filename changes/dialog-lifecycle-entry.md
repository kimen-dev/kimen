---
'@kimen/elements': minor
'@kimen/react': minor
'@kimen/react-native': minor
'@kimen/catalog': minor
---

- Keep dialog content opaque when entry focus lands. Native drawers also keep the panel opaque during their entrance.
- Correlate each dialog close with the opening ID from `ki-open` or `onKiOpen`, including when the dialog reopens immediately after Escape.
- Provide an optional visible dialog description for assistive technology on web and native.
