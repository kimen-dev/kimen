---
'@kimen/elements': minor
'@kimen/react-native': patch
---

Form and action fixes from the 0.15.0 review:

- `ki-select` commits the highlighted option when Tab or Shift+Tab leaves the open list, and moves focus on. Before, the highlight was discarded.
- `ki-time-input` reads shorthand times such as `9`, `930`, `21.15` or `9 pm`. Without a day period the hour is read on the 24-hour clock.
- `ki-time-slot-picker` writes the summary range with the same time format as its buttons.
- `ki-slider`, `ki-rating`, `ki-color-picker`, `ki-list` and `ki-file-upload` gain `validity`, `validationMessage`, `willValidate`, `checkValidity()` and `reportValidity()`. `ki-combobox`, `ki-number-input` and `ki-date-picker` gain `validity`, `validationMessage` and `willValidate`.
- `ki-copy-button` paints `variant="outline"` as the outline button.
