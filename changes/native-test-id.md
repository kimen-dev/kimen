---
'@kimen/react-native': patch
---

Every native component accepts `testID` and sets it on its outermost native view, so Detox, Maestro and the Expo automation tools can find it. Overlays set it on their surface while presented. The Expo gallery gives each example its tag as `testID`.
