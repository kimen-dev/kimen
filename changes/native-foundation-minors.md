---
'@kimen/react-native': minor
---

- Compose attached split menus and labeled toggle tooltips with native ButtonGroup controls. Dismiss a tooltip when its trigger is replaced or becomes unavailable.
- Expose Android disclosure actions for composed button names and render-prop overlay triggers. Localize Android action labels and standalone disclosure state announcements with the native theme provider’s `disclosureLabels`.
- Preserve Material 3 control depth on Android 7 and 8 with token-derived elevation.
- Use host-provided window safe-area insets for fixed and modal overlays. Preserve system insets by default on iOS and keep content mounted when the inset source changes. Keep the inline insets when a fixed FAB overrides the bottom inset.
- Match quaternary mouse and pen hover paint in native CopyButton and CodeBlock when the host enables React Native pointer dispatch. Keep hover state current when a control changes variant.
