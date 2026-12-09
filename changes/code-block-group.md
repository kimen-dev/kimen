---
'@kimen/elements': patch
'@kimen/react-native': patch
---

- `ki-code-block` exposes its code area as a named group instead of a landmark region, so several snippets with the same file name no longer repeat a landmark.
- The code area is a Tab stop only while its content overflows.
- Its accessible name reads the file name and the language, such as "main.ts, TypeScript", on web and React Native. The visible caption does not change.
