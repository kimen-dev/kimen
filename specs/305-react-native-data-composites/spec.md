# Native data composites

## Derived from

Chart derives from [Chart](../180-ki-chart/feature.feature), using the shared plot geometry and a native data disclosure. Table derives from [Table](../097-ki-table/feature.feature), with row selection based on the native checkbox and native scrolling for the frame.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2 | The web matrices cover plot data and table transitions. |
| Keyboard path | | Platform traversal is covered in the web matrices and verified on device. |
| Assistive-tech outcome | S1, S2, S3 | |
| Form participation | | Chart and table dispatch actions outside form submission. |
| Theming | | The web matrices cover token colors, density and contrast. |

## Gherkin

```gherkin
Feature: Inspect and act on native data composites
  People can compare data and complete actions with their device's accessibility controls.

  # S1
  Scenario: Accessibility activation selects one chart value
    Given a chart with April revenue of 52 and its data visible
    When the person activates April revenue with assistive technology
    Then the app receives one selection for April revenue of 52

  # S2
  Scenario: Accessibility activation changes one table selection
    Given a selectable table with an unchecked Billing API record
    When the person checks Billing API with assistive technology
    Then the app receives one selection update with the Billing API key

  # S3
  Scenario: Large text keeps the whole record readable
    Given a native table with long header and record names at double text size
    When the person reads the table
    Then the whole header and record names remain available
```

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-chart

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | SVG draws vertical, grouped, stacked and horizontal bars. |
| S2 | Applies | Line, area and scatter geometry use the shared axes. |
| S3 | Applies | The ring, total and named shares identify the parts. |
| S4 | Adapted | With native pointer delivery enabled, pointing previews category values. Activation commits the datum and emits the selection. On a stock host, tapping a band renders the selected reading and emits the selection. |
| S5 | Adapted | The platform traverses individually named values in View data. Activation selects. |
| S6 | Adapted | View data toggles a named native list of values. |
| S7 | Applies | The app resolves the named dataset. |
| S8 | Applies | The description and empty message explain unavailable data. |
| S9 | Adapted | Native layout supplies plot width and device direction supplies category order. |
| S10 | Adapted | The generated increased-contrast theme supplies stronger grid and baseline inks. |
| S11 | Not applicable | Guarded spec validation belongs to GenUI. |
| S12 | Adapted | The native onKiSelect callback receives the same scalar action values. |
| S13 | Adapted | The horizontal viewport keeps dense plots scrollable. Separate data actions have native touch targets. |
| S14 | Not applicable | The plain MCP host renders its own static web output. |
| S15 | Applies | Native heatmaps show the ranges and distinguish zero from missing data. |
| S16 | Adapted | The platform traverses exposed matrix coordinates in reading order. Activation selects. |
| S17 | Applies | Native text wraps and ranked values are sorted descending. |
| S18 | Adapted | Platform activation follows links through the native routing policy. |
| S19 | Adapted | The inline details, legend and data disclosure share status words. |
| S20 | Adapted | A native theme override repaints the highest sequential color. |
| S21 | Not applicable | Guarded spec validation belongs to GenUI. |
| S22 | Not applicable | The guarded renderer scenario belongs to GenUI. Native ranking activation uses the shared URL policy. |
| S23 | Applies | Conversion and drop-off use the same ratios. |
| S24 | Adapted | The native data list exposes bin counts and reference values. |
| S25 | Applies | Combo marks and values share a single measure scale. |
| S26 | Adapted | The platform traverses the declared axis order. Each axis exposes its scores, and the shared plot paints the axis labels with a chart-surface halo above the marks. |
| S27 | Adapted | The platform traverses node and flow actions in reading order. |
| S28 | Adapted | The native data list names each flow and its value. The shared plot paints the node labels with a chart-surface halo above idle and active flows. |
| S29 | Not applicable | Guarded spec validation belongs to GenUI. |
| S30 | Adapted | A native theme override repaints the first chart color. |
| S31 | Applies | Incomplete radar data displays the description and empty message. |
| S32 | Adapted | Clearing the explicit width prop restores the requested count in the shared histogram model. |
| S33 | Not applicable | Structured validation belongs to the guarded GenUI renderer. |
| S34 | Adapted | The native filled ranking keeps its end-aligned disclosure and platform touch target. |
| S35 | Applies | Compact bar, line and area plots share the 150 dp plot height, visible title and description, and end-aligned data disclosure. |
| S36 | Applies | Native plots share the date label placement. |
| S37 | Applies | Native funnel and flow drawings share the narrow layout. |
| S38 | Applies | Native donut and funnel shares use the shared wording. |

### ki-table

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | A native horizontal frame contains every column. |
| S2 | Applies | The host receives one sort request and retains control of rows and sort state. |
| S3 | Applies | A row selection updates the bulk control and reports the row key. |
| S4 | Applies | The bulk control selects or clears all unique keyed rows in displayed order. |
| S5 | Applies | Replacing rows preserves selection for the keys still present. |
| S6 | Adapted | Busy state is exposed and a passive placeholder follows current rows. |
| S7 | Adapted | The native vertical list can pin its header. |
| S8 | Applies | Disabling selection removes the selection column and local selection. |
| S9 | Adapted | The platform traverses each sort action and dispatches activation. |
| S10 | Adapted | The platform traverses each enabled checkbox and dispatches activation. |
| S11 | Adapted | The native scroll view owns traversal and scrolling. There is no authored arrow handler. |
| S12 | Applies | The caption and headings remain named. Values carry row and column context without absorbing interactive cell controls. |
| S13 | Applies | Both selection labels use the supplied text. |
| S14 | Adapted | Density sets minimum heights. Rows grow with text, and numeric cells align at the logical end. |
| S15 | Applies | The sticky table uses separate fill and linear-gradient tokens for the frame and heading row. |
| S16 | Adapted | Token-backed focus and selection indicators remain distinct in native increased contrast. |
| S17 | Applies | The placeholder is static. |
| S18 | Adapted | Native sort and selection surfaces have a minimum 44 dp target. |
| S19 | Adapted | Typed JSX booleans take the same defaults and can change on an existing instance. |
| S20 | Adapted | Generated native tokens paint resting metadata and numeric cells. |
| S21 | Not applicable | A native table is not a focusable scroll area with a keyboard focus ring, so no ring needs to stay above its header. |
| S22 | Not applicable | Native selection rows lay out their controls with flex, without the web checkbox line box. |
