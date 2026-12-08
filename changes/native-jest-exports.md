---
'@kimen/react-native': patch
---

Every entry publishes a `default` condition instead of `import`, so Jest with `@react-native/jest-preset` resolves imports such as `@kimen/react-native/ki-button`. The README shows the `transformIgnorePatterns` an application needs.
