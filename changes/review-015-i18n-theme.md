---
'@kimen/tokens': patch
'@kimen/elements': patch
'@kimen/react-native': patch
'@kimen/animation': patch
---

- Material 3: the `ki-sources` summary is a small button with a chevron instead of the native disclosure, a disabled `ki-tab` no longer looks hovered, and `ki-board`, `ki-diagram`, `ki-test-results` and `ki-transcript` recover the space between their parts.
- Spanish: the clear actions of `ki-data-table` and `ki-filter-bar` read "Quitar selección" and "Quitar filtros".
- A count of one reads in the singular in English and Spanish. The locale packs gain `selectionCountLabelOne`, `resultsLabelOne`, `countLabelOne` and `showInternalLabelOne`; a pack without them keeps the English singular.
- `ki-file-card`, `ki-terminal` and `ki-rating` write decimals in the page's language on the web; React Native `ki-rating` follows the device's locale.
- `ki-scene-analogy`, `ki-scene-ladder` and `ki-scene-code-morph` no longer shrink long text below a legible size: it truncates or takes a wider line, and the scene description keeps the complete text.
