---
'@kimen/react-native': minor
'@kimen/tokens': minor
---

Build a native selector and individual token groups from the same app-owned
theme that styles the web. Use the optional native output of
`kimen-tokens build-theme` or project compiled profiles in Node with
`createNativeTheme` from `@kimen/react-native/build-theme`.

Use `useKimenThemeIdentity()` to identify a consumer theme at runtime.
The existing `useKimenTheme().theme` keeps its built-in name type.
