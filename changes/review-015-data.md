---
'@kimen/elements': patch
'@kimen/react-native': patch
'@kimen/tokens': patch
---

Data and chart components show what they are given.

- `ki-progress` circular, `ki-context-meter` and the loading spinner of `ki-button` and `ki-icon-button` paint the arc they stand for at every size, with a round ring.
- `ki-stat` shows a written value or change that is not one number (`12,5`, `n/a`) as written and keeps the sign of `+4`. `value` and `delta` accept a number or a string. The change and its reference share a baseline.
- `ki-data-table` accepts numeric row ids, as text in selection, events and actions. Search ignores case and accents and matches the text as displayed.
- `ki-chart` keeps date labels inside the plot, fits funnel and sankey drawings in narrow cards and never names a donut or funnel part 100 % or 0 % unless it is.
- `ki-meter` gauge readings stand on the page without a plate.
- `ki-calendar` heads the week view with its range and lists the days one under another in narrow containers.
- `ki-table`, `ki-data-table`, `ki-list` and `ki-tree` selection marks sit on the row text and follow `ki-checkbox` and `ki-radio`: a control edge while off, ink once on.
