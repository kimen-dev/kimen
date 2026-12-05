---
'@kimen/react-native': patch
---

- Native controls share focus handling. Read-only fields retain native reading and selection affordances and paint the theme ring when React Native reports focus.
- Interactive lists keep selection on identifiable rows when an unkeyed option is inserted or moved. Timeline preserves identifiable disclosures while applying its chronological order.
- Native number, relative-time and Timeline timestamp views use localized fallbacks for the reported Hermes `Intl` gaps.
