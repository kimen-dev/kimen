---
'@kimen/elements': minor
---

- Add an optional hard character limit to `KiTextarea` on web and React Native. Soft is the default on both platforms. On native, set `maxlengthMode="hard"` to cap typing and pasting.
- On web, validate normalized text against both length limits after user edits and host writes. A trusted paste that clips below the minimum blocks submission, and host writes that change the text reset the blur commit baseline.
- Preserve custom errors after unchanged edits and commit controlled React edits on blur. Web paste honors `beforeinput` cancellation. Textarea validation messages support English and Spanish on web and React Native.
- Web paste uses the limits in force after `beforeinput` and places the caret after the accepted insertion, including when the value stays the same. A form reset restores the blur commit baseline. Explicit error messages keep the author's wording.
