---
'@kimen/react-native': patch
---

- Native controls share focus handling. Read-only fields retain native reading and selection affordances and paint the theme ring when React Native reports focus.
- Interactive lists keep selection on identifiable rows when an unkeyed option is inserted or moved. Timeline preserves identifiable disclosures while applying its chronological order.
- Native numbers use localized fallbacks for the reported Hermes `Intl` gaps and keep the original measurement visible when iOS unit conversion prevents compact formatting. RelativeTime and Timeline use the platform formatter and show an absolute date when relative formatting is unavailable.
