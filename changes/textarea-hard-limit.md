---
'@kimen/elements': minor
---

- Add an optional hard character limit to `KiTextarea` on web and React Native. Soft is the default on both platforms. On native, set `maxlengthMode="hard"` to cap typing and pasting.
- Keep over-limit host drafts visible and editable on native while reporting the length error.
