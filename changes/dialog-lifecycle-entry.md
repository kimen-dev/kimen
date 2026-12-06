---
'@kimen/elements': minor
'@kimen/react': minor
'@kimen/react-native': minor
'@kimen/catalog': minor
---

- Keep dialog content opaque when entry focus lands. Native drawers also keep the panel opaque during their entrance.
- Correlate each dialog close with the opening ID from `ki-open` or `onKiOpen`, including when the dialog reopens immediately after Escape.
- Provide an optional visible dialog description for assistive technology on web and native.
- Preserve native dialog and confirmation action focus targets across responsive layouts.
- Reconcile supplied mutable props with their live values in React. Leave a mutable prop unset to let the component manage it.
- Restore the element defaults when React removes a configuration prop.
- Resolve native Dialog entry focus before `onKiOpen`. Keep Drawer dismissal guarded during a mode change.

The dialog reflects requested visibility, records accepted dismissals immediately, and settles a modal transition before handling a new one. Close details distinguish fullscreen dismissal requests from completed dismissals. Native dialog and drawer visibility resynchronizes when the open prop changes.
