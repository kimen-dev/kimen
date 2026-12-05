---
'@kimen/react-native': patch
---

- Defer native menu panels, wizard steps defined from schema, and Markdown code and callout views until their components need them.
- Keep native startup bundles within dedicated gzip budgets and continue measuring the full consumer bundles.
