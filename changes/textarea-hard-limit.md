---
'@kimen/elements': minor
---

- Add an optional hard character limit to `KiTextarea` on web and React Native. Soft is the default on both platforms. On native, set `maxlengthMode="hard"` to cap typing and pasting.
- On web, validate normalized text against both length limits after user edits and host writes. A trusted paste that clips below the minimum blocks submission, and host writes reset the blur commit baseline.
