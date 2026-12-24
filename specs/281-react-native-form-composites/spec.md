# React Native form composites

## Behavior contract

```gherkin
Feature: Native form composites expose mobile actions
  People can reorder values, adjust ranges and dismiss pickers through platform accessibility.

  # S1
  Scenario: Reorder an input chip through an accessibility action
    Given a reorderable group displays "Europe" before "Americas"
    When assistive technology moves "Europe" later
    Then "Americas" precedes "Europe"
    And the group reports the new order

  # S2
  Scenario: Platform focus leaves a segmented choice unchanged
    Given the native View group has "List" selected and "Grid" available
    When the platform moves focus to "Grid"
    Then "List" remains selected

  # S3
  Scenario: Increment a rating by its configured precision
    Given a native rating displays 2 with half-step precision
    When assistive technology increments the rating
    Then the rating reports 2.5

  # S4
  Scenario: Commit a slider value through an accessibility action
    Given a native slider displays 3 with a maximum of 4 and a step of 1
    When assistive technology increments the slider
    Then the slider reports a committed value of 4

  # S5
  Scenario: Dismiss a picker through the platform
    Given the native Region picker is open with "Europe" committed
    When the platform requests dismissal
    Then the picker closes with "Europe" still committed
    And screen-reader focus returns to its trigger

  # S6
  Scenario: Submit portable file descriptors alongside repeated values
    Given a form has a file called "routes.csv" and a repeated name with text and a file
    When the user submits the form
    Then the response preserves both files' names, MIME types, byte sizes and URIs
    And the repeated name retains both its text and file values

  # S7
  Scenario: A custom option retains its display and submitted value
    Given a custom option with an authored row, a collapsed label and a spoken name
    When the user selects the option
    Then the field displays its collapsed label and exposes the spoken name
    And the selection reports the option's submitted value

  # S8
  Scenario: Custom chip content uses its supplied spoken name for removal
    Given a removable chip with custom visual content and a supplied spoken name
    When assistive technology reads the removal action
    Then the action name includes the supplied spoken name

  # S9
  Scenario Outline: A controlled combobox distinguishes clearing from restoring an empty-valued choice
    Given the native combobox has "Acme" selected and "No company" has an empty value
    When the app writes <value>
    Then the field <result> without a selection event

    Examples:
      | value                        | result                 |
      | an empty string              | clears its text        |
      | an array with an empty entry | displays "No company"  |
      | an empty array               | clears its text        |

  # S10
  Scenario: A controlled combobox keeps an empty-valued choice when the app echoes it
    Given a native combobox with a choice named "No company" whose value is empty
    When the user chooses "No company" and the app later echoes the submitted value
    Then the field displays "No company"
    And the choice is marked selected when the picker reopens, even if its options were reloaded

  # S11
  Scenario: A disabled native fieldset takes precedence over a nested fieldset
    Given a disabled native fieldset contains an enabled fieldset with a named editor
    When the outer fieldset becomes enabled
    Then the editor becomes available and contributes its preserved value

  # S12
  Scenario: Move a chip without holding a drag
    Given a person picked up the Owner chip with its grip
    When the person taps the Priority grip
    Then Owner precedes Priority and the group reports the move once

  # S13
  Scenario: Opening a select with nothing chosen marks no option
    Given a select "Country" with no option chosen
    When the user opens its options
    Then no option looks chosen or active
    And the filter shows the field's label as its hint
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S3, S4, S5, S7, S9, S10, S12, S13 | Native reorder, adjustment, dismissal, and selection. |
| Keyboard path | S2, S5 | The platform owns hardware traversal and the dismissal path. |
| Assistive-tech outcome | S1, S2, S3, S4, S5, S7, S8 | Native focus and actions expose equivalent outcomes. |
| Form participation | S6, S11 | Portable entries survive collection and disabled groups preserve their fields. |
| Theming | | Existing web theme scenarios apply through the generated native theme. |

## Derived from

[075-ki-chip](../075-ki-chip/feature.feature), [082-ki-segmented-control](../082-ki-segmented-control/feature.feature), [120-ki-rating](../120-ki-rating/feature.feature), [102-ki-slider](../102-ki-slider/feature.feature), [005-ki-select](../005-ki-select/feature.feature), [095-ki-combobox](../095-ki-combobox/feature.feature), [099-ki-search](../099-ki-search/feature.feature), [224-ki-filter-bar](../224-ki-filter-bar/feature.feature), [217-ki-form](../217-ki-form/feature.feature).

[290-component-landmarks](../290-component-landmarks/feature.feature) covers the form heading and host landmarks.

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-chip

**Adapted iOS focus.** Full Keyboard Access paints focus for chip, reorder and remove controls. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Activating the filter toggles selection. |
| S2 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S3 | Applies | An assist chip reports its value on activation. |
| S4 | Adapted | Platform focus and activation replace the web Space handler. |
| S5 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S6 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S7 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S8 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S9 | Applies | An assist chip is a named button. The host can supply an explicit label for custom content. |
| S10 | Applies | A disabled pill declines activation and removal. |
| S11 | Adapted | The generated native theme supplies selection paint. |
| S12 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S13 | Applies | A synchronous veto preserves the chip. |
| S14 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S15 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S16 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S17 | Not applicable | The companion `ki-chip-group` covers this scenario. |
| S18 | Adapted | The native selected mark and shape use the generated chip theme. |
| S19 | Applies | The full removal name overrides the action prefix and the chip's spoken label. |

### ki-chip-group

**Adapted iOS focus.** Full Keyboard Access paints focus for its chip, reorder and remove controls. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The companion `ki-chip` covers this scenario. |
| S2 | Adapted | The next available remove action receives screen-reader focus. Stock React Native does not move hardware focus to a generic view imperatively. |
| S3 | Not applicable | The companion `ki-chip` covers this scenario. |
| S4 | Not applicable | The companion `ki-chip` covers this scenario. |
| S5 | Adapted | Removing the final chip returns screen-reader focus to the linked target. A linked TextInput also receives an input focus request. |
| S6 | Adapted | Move-earlier and move-later accessibility actions reorder in reading order. |
| S7 | Applies | Dragging the native grip moves the chip into reading order. |
| S8 | Adapted | A stationary group label identifies the collection and leaves each action reachable. |
| S9 | Not applicable | The companion `ki-chip` covers this scenario. |
| S10 | Not applicable | The companion `ki-chip` covers this scenario. |
| S11 | Not applicable | The companion `ki-chip` covers this scenario. |
| S12 | Applies | Tapping one grip picks up its chip, and tapping another places it. |
| S13 | Not applicable | The companion `ki-chip` covers this scenario. |
| S14 | Applies | Dropping in a measured gap inserts the chip between its neighbors. |
| S15 | Applies | Dropping in the trailing space appends the chip. |
| S16 | Applies | A token-backed insertion marker follows the drag and clears on release. |
| S17 | Applies | A named grip exposes pick-and-place and move-earlier or move-later accessibility actions. |
| S18 | Not applicable | The companion `ki-chip` covers this scenario. |
| S19 | Not applicable | The companion `ki-chip` covers this scenario. |

### ki-segment

**Adapted iOS focus.** Full Keyboard Access paints focus for the option. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S2 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S3 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S4 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S5 | Applies | An icon-only segment exposes the supplied name. |
| S6 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S7 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S8 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S9 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S10 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S11 | Adapted | Each native segment has at least a 44 dp activation surface. |
| S12 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S13 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S14 | Not applicable | The companion `ki-segmented-control` covers this scenario. |
| S15 | Applies | A long label wraps within the segment. |
| S16 | Not applicable | React boolean props replace markup attribute coercion. |
| S17 | Adapted | The generated theme supplies selected ink. |

### ki-segmented-control

**Adapted iOS focus.** Full Keyboard Access paints focus for its segments. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The first available choice is selected by default. |
| S2 | Applies | Activation applies one choice. |
| S3 | Adapted | Platform traversal follows authored order and preserves selection until activation. |
| S4 | Adapted | Platform traversal follows authored order and preserves selection until activation. |
| S5 | Not applicable | The companion `ki-segment` covers this scenario. |
| S6 | Applies | A segmented selection is independent of form submission. |
| S7 | Adapted | The native theme styles selection. |
| S8 | Applies | Increased contrast keeps the selected boundary discernible against the track and selected fill, and unselected segments omit that edge. |
| S9 | Adapted | Selection changes without animation. |
| S10 | Adapted | Platform traversal follows authored order and preserves selection until activation. |
| S11 | Not applicable | The companion `ki-segment` covers this scenario. |
| S12 | Applies | Full-width segments share available space. |
| S13 | Applies | A host value update is silent. |
| S14 | Applies | Unavailable choices leave selection to the next eligible option. |
| S15 | Not applicable | The companion `ki-segment` covers this scenario. |
| S16 | Not applicable | The companion `ki-segment` covers this scenario. |
| S17 | Not applicable | The companion `ki-segment` covers this scenario. |

### ki-rating

**Adapted iOS focus.** Full Keyboard Access paints focus for the adjustable rating. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | A half step is drawn with partial artwork. |
| S2 | Adapted | A native glyph surface commits a full step. |
| S3 | Adapted | The leading half of a glyph surface commits a half step. |
| S4 | Adapted | One adjustable element replaces the set of web radio stops. |
| S5 | Adapted | Increment and decrement actions replace arrow navigation. An adjustment beyond either end of the scale emits no proposal. |
| S6 | Adapted | Native adjustable actions replace keyboard selection in the radio group. |
| S7 | Adapted | Hit positions follow logical direction and accessibility steps retain numeric order. |
| S8 | Applies | A read-only score exposes one image. |
| S9 | Adapted | The adjustable element exposes its name, bounds and score. |
| S10 | Applies | A named rating contributes its selected numeric score. |
| S11 | Applies | A required rating with no choice blocks submission. |
| S12 | Applies | Reset restores the uncontrolled starting rating. |
| S13 | Applies | A disabled KiFormFieldset makes the rating unavailable and excludes its entry. |
| S14 | Adapted | The generated theme supplies fill and stroke. |
| S15 | Applies | Filled and outlined stars stay distinguishable in increased contrast. |
| S16 | Adapted | Adjustment is immediate with no animation. |
| S17 | Adapted | A glyph press surface measures at least 44 dp. |
| S18 | Applies | An unavailable glyph falls back and has a development diagnostic. |
| S19 | Applies | Custom glyph labels that still name stars produce a development diagnostic. |
| S20 | Applies | The registered heart glyph renders. |
| S21 | Applies | Neutral is the default palette. |
| S22 | Applies | Primary supplies featured ink. |
| S23 | Applies | Onmars resolves each color scheme. |
| S24 | Applies | Material 3 resolves each tone. |
| S25 | Adapted | A repeated native press reports a proposal while the committed adjustable value stays fixed until the host writes it. |
| S26 | Adapted | A repeat press reports the same current and proposed score. A bounded accessibility adjustment is silent. |
| S27 | Not applicable | Native ratings have no HTML form reset or FormData. |
| S28 | Adapted | Score patterns name the adjustable value and read-only image, and the required message serves as the unanswered hint. Native has one adjustable control and no browser validation. |
| S29 | Applies | The label dims to the disabled text ink. |

### ki-slider

**Adapted iOS focus.** Full Keyboard Access paints focus for each adjustable thumb. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | A responder drag previews changes and release commits. |
| S2 | Applies | The range endpoints cannot cross. |
| S3 | Adapted | Native increment and decrement actions replace the web key handler. |
| S4 | Adapted | Each thumb has a separate name and formatted value. Android reports fractional values in integer step units. |
| S5 | Applies | A named slider contributes a number for one thumb and a comma-separated pair for a range. |
| S6 | Applies | Reset restores the uncontrolled starting selection. |
| S7 | Adapted | A token-backed boundary distinguishes the unfilled track from adjoining surfaces when needed. |
| S8 | Adapted | An RTL centered track fills toward the logical minimum. |
| S9 | Applies | An upward drag increases a vertical value. |
| S10 | Adapted | Each actual thumb responder is at least 44 dp. |
| S11 | Not applicable | The native A2UI renderer belongs to a later lot. |
| S12 | Applies | A disabled KiFormFieldset makes the slider unavailable and excludes its entry. |
| S13 | Not applicable | React boolean props replace markup attribute coercion. |
| S14 | Adapted | The generated native theme styles each grip independently of the track. |
| S15 | Adapted | The theme supplies disabled thumb paint. |
| S16 | Applies | The track or its outline contrasts against the adjoining surfaces by at least 3:1. |
| S17 | Applies | The label and the readout dim to the disabled text ink. |

### ki-select

**Adapted iOS focus.** Full Keyboard Access paints focus for its trigger, options and close action. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Choosing a row updates the committed value once. |
| S2 | Applies | The trigger opens from a closed placeholder state. |
| S3 | Applies | Disabled triggers decline activation. |
| S4 | Not applicable | The companion `ki-option` covers this scenario. |
| S5 | Applies | An unmatched host value shows the placeholder. |
| S20 | Adapted | The modal scrim dismisses without committing. |
| S25 | Adapted | The shared reconciliation model tracks the React row key. An uncontrolled choice follows its changed effective value. A controlled choice re-resolves the host value. Removing a selected keyed row clears the selection even when another option has its value. Unkeyed arrays reconcile by position. Give rows stable keys when inserting, removing or reordering them. |
| S28 | Not applicable | React boolean props replace markup attribute coercion. |
| S6 | Adapted | The platform focuses the trigger and native theme supplies a visible focus ring. |
| S7 | Adapted | Activating the trigger opens a native modal and focuses the current enabled option. |
| S8 | Adapted | Native activation commits the focusable row and dismisses. Custom option content stays visible. Authored caption text supplies the default for collapsed text, typeahead and speech, including when a component receives that text as children. A label overrides the visible text and matching, and an accessibility label overrides speech. An option with no authored content uses the label or value. If an opaque caption lays out no text, the visible row and collapsed value use the supplied value. Typeahead uses that fallback when no authored text or label is available. A caption hidden from assistive technology stays visible. Its option can be activated by its field label and position, and the collapsed accessibility value omits the hidden caption. The submitted value uses authored text or the label when value is omitted. An option without either keeps the legacy empty submitted value, including blank and description-only rows. |
| S9 | Adapted | Android Back and Escape, iOS accessibility escape, and the explicit close action discard the draft. |
| S10 | Not applicable | Platform focus traversal replaces the web Home and End key handlers. |
| S21 | Not applicable | Native Tab traverses the presented modal. The close action dismisses it. |
| S22 | Adapted | Unavailable options leave hardware focus traversal. |
| S23 | Adapted | With no selection, initial accessibility focus goes to the first enabled option. |
| S27 | Adapted | A native text editor uses the shared prefix match to locate options by label or authored caption, including captions passed to a component. |
| S11 | Applies | The native trigger exposes its name, role and current value. |
| S12 | Adapted | A named native list exposes individually named option rows and their selected state. |
| S13 | Applies | The selected value submits under the field name. |
| S14 | Applies | A required empty select blocks submission. |
| S15 | Applies | Reset restores the uncontrolled starting selection. |
| S16 | Applies | A disabled KiFormFieldset makes the select inert and excludes its entry. |
| S24 | Applies | A select with no committed selection contributes no entry. |
| S17 | Adapted | The generated native theme supplies all styling. |
| S18 | Adapted | The host selects a dark theme profile. |
| S19 | Adapted | The native direction follows the platform. |
| S29 | Adapted | With native pointer delivery enabled, the trigger uses the themed hover background. The default host retains its focus and press paint. |
| S30 | Adapted | The modal list uses the select surface token. |
| S31 | Adapted | A native token controls trigger minimum width. |
| S32 | Not applicable | A native modal lays out the picker without browser anchors or overflow clipping. |
| S33 | Not applicable | The native option contract has no per-option language or direction props. The platform supplies language and direction for the picker. |
| S34 | Adapted | The native controlled `value` distinguishes an explicit empty string from an omitted prop. Native select has no HTML form data. |
| S35 | Applies | `labelHidden` hides the label from view and keeps it as the field's accessibility label. |

### ki-option

**Adapted iOS focus.** Full Keyboard Access paints focus for the option row. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The companion `ki-select` covers this scenario. |
| S2 | Not applicable | The companion `ki-select` covers this scenario. |
| S3 | Not applicable | The companion `ki-select` covers this scenario. |
| S4 | Applies | Disabled option activation leaves the picker open and reports no selection. |
| S5 | Not applicable | The companion `ki-select` covers this scenario. |
| S20 | Not applicable | The companion `ki-select` covers this scenario. |
| S25 | Not applicable | The companion `ki-select` covers this scenario. |
| S28 | Not applicable | The companion `ki-select` covers this scenario. |
| S6 | Not applicable | The companion `ki-select` covers this scenario. |
| S7 | Not applicable | The companion `ki-select` covers this scenario. |
| S8 | Not applicable | The companion `ki-select` covers this scenario. |
| S9 | Not applicable | The companion `ki-select` covers this scenario. |
| S10 | Not applicable | The companion `ki-select` covers this scenario. |
| S21 | Not applicable | The companion `ki-select` covers this scenario. |
| S22 | Not applicable | The companion `ki-select` covers this scenario. |
| S23 | Not applicable | The companion `ki-select` covers this scenario. |
| S27 | Not applicable | The companion `ki-select` covers this scenario. |
| S11 | Not applicable | The companion `ki-select` covers this scenario. |
| S12 | Adapted | A native option exposes selection and description to assistive technology. |
| S13 | Not applicable | The companion `ki-select` covers this scenario. |
| S14 | Not applicable | The companion `ki-select` covers this scenario. |
| S15 | Not applicable | The companion `ki-select` covers this scenario. |
| S16 | Not applicable | The companion `ki-select` covers this scenario. |
| S24 | Not applicable | The companion `ki-select` covers this scenario. |
| S17 | Not applicable | The companion `ki-select` covers this scenario. |
| S18 | Not applicable | The companion `ki-select` covers this scenario. |
| S19 | Not applicable | The companion `ki-select` covers this scenario. |
| S29 | Not applicable | The companion `ki-select` covers this scenario. |
| S30 | Not applicable | The companion `ki-select` covers this scenario. |
| S31 | Not applicable | The companion `ki-select` covers this scenario. |
| S32 | Not applicable | Native rows are inside the select modal and use its layout. |
| S33 | Not applicable | The native option contract has no per-option language or direction props. |
| S34 | Not applicable | The companion `ki-select` resolves the value and exposes the selected label. |
| S35 | Not applicable | Options have no label of their own to hide; the select owns it. |

### ki-select option lists

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The native picker shows each group heading above its own rows. |
| S2 | Adapted | A heading is exposed as a header and each row keeps its own name and selected state. Native views have no group role. |
| S3 | Applies | A heading is a plain view with no press or selection. |
| S4 | Adapted | Platform focus traversal replaces the arrow keys, and a heading takes no focus. |
| S5 | Adapted | The shared prefix match runs over the option rows only, whatever their group. |
| S6 | Applies | Choosing a row inside a group commits its value once and submits it under the field name. |
| S7 | Applies | End content shows after the label of a row. |
| S8 | Adapted | End content is hidden from the row name and spoken as the row hint with its description. |
| S9 | Adapted | A divider child draws a hairline between rows and is hidden from assistive technology. |
| S10 | Applies | A footer shows below the rows in the picker. |
| S11 | Adapted | The footer is static text in the picker, outside the option rows, and takes no focus. |
| S12 | Adapted | The generated native theme supplies the heading ink from the `ki-option-group` token group. |
| S13 | Not applicable | Native has no scriptless first paint and no native select fallback. |

### ki-option end content

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The companion `ki-select` covers this scenario. |
| S2 | Not applicable | The companion `ki-select` covers this scenario. |
| S3 | Not applicable | The companion `ki-select` covers this scenario. |
| S4 | Not applicable | The companion `ki-select` covers this scenario. |
| S5 | Not applicable | The companion `ki-select` covers this scenario. |
| S6 | Not applicable | The companion `ki-select` covers this scenario. |
| S7 | Applies | End content shows after the label of a row. |
| S8 | Adapted | End content is hidden from the row name and spoken as the row hint with its description. |
| S9 | Not applicable | The companion `ki-select` covers this scenario. |
| S10 | Not applicable | The companion `ki-select` covers this scenario. |
| S11 | Not applicable | The companion `ki-select` covers this scenario. |
| S12 | Not applicable | The companion `ki-select` covers this scenario. |
| S13 | Not applicable | The companion `ki-select` covers this scenario. |

### ki-option-group

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The native picker shows each group heading above its own rows. |
| S2 | Adapted | A heading is exposed as a header and each row keeps its own name and selected state. Native views have no group role. |
| S3 | Applies | A heading is a plain view with no press or selection. |
| S4 | Adapted | Platform focus traversal replaces the arrow keys, and a heading takes no focus. |
| S5 | Adapted | The shared prefix match runs over the option rows only, whatever their group. |
| S6 | Applies | Choosing a row inside a group commits its value once and submits it under the field name. |
| S7 | Not applicable | The companion `ki-select` and `ki-option` cover this scenario. |
| S8 | Not applicable | The companion `ki-select` and `ki-option` cover this scenario. |
| S9 | Not applicable | The companion `ki-select` and `ki-option` cover this scenario. |
| S10 | Not applicable | The companion `ki-select` and `ki-option` cover this scenario. |
| S11 | Not applicable | The companion `ki-select` and `ki-option` cover this scenario. |
| S12 | Adapted | The generated native theme supplies the heading ink from the `ki-option-group` token group. |
| S13 | Not applicable | The companion `ki-select` covers this scenario. |

### ki-combobox

**Adapted iOS focus.** Full Keyboard Access paints focus for suggestion rows, chip removal and the close action. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Text input filters on the displayed option text, including authored text passed to a caption component, or the explicit KiOption label. Results retain the authored caption and highlight matching runs in plain text. |
| S2 | Applies | Choosing a row commits its value and projects the display label. An omitted value follows the existing authored-text concatenation, with the explicit KiOption label and then an empty string as fallbacks. An independent empty string clears the field. An empty string echoed by the host keeps the chosen row, including when the host still supplies the previous value while saving. An empty array clears the field, and an array containing an empty string restores the empty-valued choice. |
| S3 | Applies | An enabled custom choice becomes a removable tag. |
| S4 | Applies | Loading replaces the suggestions. |
| S5 | Adapted | Each available option receives native traversal and native activation commits it. |
| S6 | Adapted | Android Back and Escape, iOS accessibility escape, and the explicit close action dismiss suggestions. |
| S7 | Applies | Backspace removes the last choice from an empty query without closing or moving focus from the editor. |
| S8 | Adapted | The field exposes its name, current text and announced result count. Options share the Select name precedence. An explicit KiOption accessibilityLabel names the result while preserving its authored visible content. A result without a declared caption uses its value as a visible and spoken fallback. Explicitly hidden captions stay out of the option name. Such results use the field label and position so the action remains named. |
| S9 | Applies | Each selected value has a separately named remove action sourced from its spoken label, visible caption or value. |
| S10 | Applies | Committed selections submit as repeated entries under the control name. |
| S11 | Applies | A required combobox needs a committed selection before submission. |
| S12 | Applies | Reset restores the uncontrolled starting selection and discards the query. |
| S13 | Adapted | The generated theme supplies field and row tokens. |
| S14 | Applies | The focused native choice shows the increased-contrast outline. |
| S15 | Adapted | Pending text is static under reduced motion. |
| S16 | Adapted | Field and option rows use the platform direction. |
| S17 | Adapted | The actual remove target and options are at least 44 dp. |
| S18 | Not applicable | Native A2UI rendering belongs to a later lot. |
| S19 | Not applicable | React boolean props replace markup attribute coercion. |
| S20 | Not applicable | The scenario resolves the editor for implicit HTML form submission. Native forms are owned by the host. |
| S21 | Not applicable | This scenario requires Enter during pending HTML form submission. |
| S22 | Not applicable | This scenario covers browser keydown repetition across suggestion selection and HTML form submission. |
| S23 | Adapted | The native callbacks receive one notification each for the committed selection, with no notification for a query. |
| S24 | Adapted | The selected option remains tinted while another row has focus. |
| S25 | Not applicable | Native combobox rows already mark each chosen option with a trailing check and show focus with the ring; the web side bar this scenario replaces never existed natively. |
| S26 | Applies | `labelHidden` hides the label from view and keeps it as the field's accessibility label. |

### ki-search

**Adapted iOS focus.** Full Keyboard Access paints focus for Back and Clear actions, suggestion rows and recent removal. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Editing opens suggestions and requests the latest text after the wait. |
| S2 | Applies | Activating a suggestion runs its query. |
| S3 | Applies | Pending state and host results coexist. |
| S4 | Adapted | Auto mode switches at the native layout breakpoint. |
| S5 | Not applicable | The companion `ki-search-suggestion` covers this scenario. |
| S6 | Adapted | Platform traversal moves through individual suggestion rows without editing the query. |
| S7 | Adapted | Native activation of a focused row runs its query. |
| S8 | Applies | Submitting the editor runs its current query. |
| S9 | Applies | Android Back and VoiceOver escape clear a nonempty query while keeping the search view open. |
| S10 | Applies | A second Back or VoiceOver escape from an empty view closes it and restores editor focus. |
| S11 | Adapted | Search accepts recent removal from the active batch, returns screen-reader focus to its field and reports the action after commit to the host callback captured at acceptance. |
| S12 | Adapted | The native search box and region carry the authored name. |
| S13 | Adapted | The native input describes and announces suggestion counts. |
| S14 | Adapted | A native Back action dismisses the modal and returns screen-reader focus. Android Back and Escape and iOS accessibility escape reach the native dismissal path. |
| S15 | Applies | The named search submits the current query. |
| S16 | Applies | Reset restores the uncontrolled initial query. |
| S17 | Adapted | The generated native theme supplies bar and surface styling. |
| S18 | Adapted | Native logical row layout follows platform direction. |
| S19 | Applies | Focusing the search field shows the increased-contrast outline around the bar. |
| S20 | Adapted | Opening is immediate with reduced motion. |
| S21 | Not applicable | The companion `ki-search-suggestion` covers this scenario. |
| S22 | Not applicable | React boolean props replace markup attribute coercion. |
| S23 | Adapted | The native bar preserves the search surface tokens. |
| S24 | Adapted | The docked view uses native themed panel paint. |
| S25 | Adapted | A native input and its actions have touch targets. |
| S26 | Adapted | The native bar uses token-backed focus paint. |
| S27 | Adapted | Clear and Back actions use native control corner tokens. |
| S28 | Adapted | With native pointer delivery enabled, the search bar and medium input use matching onmars pointer hover fill and border. The default host uses its resting and focus paint. |
| S29 | Adapted | The focused native bar uses the focus surface token. |
| S30 | Adapted | Search applies its generated text size, line height and weight. |
| S31 | Adapted | Search adjusts from native density tokens. |
| S32 | Adapted | Docked rows are individual touch-sized native option rows. |
| S33 | Adapted | The fullscreen field and actions use their native target sizes. |
| S34 | Not applicable | Native Search dispatches the query to its host. The scenario requires an HTML form. |

### ki-search-suggestion

**Adapted iOS focus.** Full Keyboard Access paints focus for the suggestion row and recent removal. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The companion `ki-search` covers this scenario. |
| S2 | Not applicable | The companion `ki-search` covers this scenario. |
| S3 | Not applicable | The companion `ki-search` covers this scenario. |
| S4 | Not applicable | The companion `ki-search` covers this scenario. |
| S5 | Applies | Matched text is highlighted in the option label. |
| S6 | Not applicable | The companion `ki-search` covers this scenario. |
| S7 | Not applicable | The companion `ki-search` covers this scenario. |
| S8 | Not applicable | The companion `ki-search` covers this scenario. |
| S9 | Not applicable | The companion `ki-search` covers this scenario. |
| S10 | Not applicable | The companion `ki-search` covers this scenario. |
| S11 | Adapted | A separate remove control replaces the browser keyboard gesture and uses the suggestion’s authored caption, including text passed to a caption component. A spoken label takes precedence and an item with a hidden caption uses its visible title or value for removal. Selection and removal retain the submitted value. |
| S12 | Not applicable | The companion `ki-search` covers this scenario. |
| S13 | Not applicable | The companion `ki-search` covers this scenario. |
| S14 | Not applicable | The companion `ki-search` covers this scenario. |
| S15 | Not applicable | The companion `ki-search` covers this scenario. |
| S16 | Not applicable | The companion `ki-search` covers this scenario. |
| S17 | Not applicable | The companion `ki-search` covers this scenario. |
| S18 | Not applicable | The companion `ki-search` covers this scenario. |
| S19 | Not applicable | The companion `ki-search` covers this scenario. |
| S20 | Not applicable | The companion `ki-search` covers this scenario. |
| S21 | Adapted | The actual remove action meets the native touch size. |
| S22 | Not applicable | The companion `ki-search` covers this scenario. |
| S23 | Not applicable | The companion `ki-search` covers this scenario. |
| S24 | Not applicable | The companion `ki-search` covers this scenario. |
| S25 | Not applicable | The companion `ki-search` covers this scenario. |
| S26 | Not applicable | The companion `ki-search` covers this scenario. |
| S27 | Not applicable | The companion `ki-search` covers this scenario. |
| S28 | Not applicable | The companion `ki-search` covers this scenario. |
| S29 | Not applicable | The companion `ki-search` covers this scenario. |
| S30 | Not applicable | The companion `ki-search` covers this scenario. |
| S31 | Not applicable | The companion `ki-search` covers this scenario. |
| S32 | Not applicable | The companion `ki-search` covers this scenario. |
| S33 | Not applicable | The companion `ki-search` covers this scenario. |
| S34 | Not applicable | A native suggestion dispatches its query through the owning search field. The scenario requires an HTML form. |

### ki-filter-bar

**Adapted iOS focus.** Full Keyboard Access paints focus for its menu triggers, actions, option rows, chips and segments. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | A native picker edit reports all filters. Android Back and Escape, iOS accessibility escape, and the close action dismiss the picker. |
| S2 | Adapted | Platform traversal and activation edit the time range. |
| S3 | Adapted | The native accessibility API announces results. |
| S4 | Adapted | The next chip receives screen-reader focus. When the last chip leaves, the native search editor receives input and screen-reader focus. |
| S5 | Applies | Clear resets search, time range and applied menus. |
| S6 | Adapted | The generated native theme supplies the panel surface. |
| S7 | Adapted | The native layout wraps the controls and scrolls the applied choices. |
| S8 | Applies | Search edits report the whole filter state. |
| S9 | Applies | Removing a chip clears just that selection. |
| S10 | Applies | Host updates resolve against the latest menu and range choices. |
| S11 | Applies | The emitted state is normalized against the current menu definitions. |
| S12 | Applies | Native filter chips toggle directly and report the combined state. |

### ki-form

**Adapted iOS focus.** Full Keyboard Access paints focus for form actions, error-summary actions and schema choice controls. Where native view focus events are available, the generated theme supplies the custom rings.

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Native preserves repeated values and portable files. The field grid follows authored order across rows and within each row. In free-form layouts, native measures committed fields on each read and submission, ordering them from top to bottom and logical start to end. |
| S2 | Adapted | Native keyboard field submission and button activation call the controller. |
| S3 | Applies | The form announces errors in the same order used for submission and focuses the first invalid field. |
| S4 | Adapted | Reset invokes each authored field reset callback and restores schema defaults. |
| S5 | Adapted | The generated native form theme supplies the grid gap. |
| S6 | Adapted | A schema produces the same typed response with mounted or suspended editors. The model validates closed choices and formats before submission. Date fields use ISO date text. |

Wizard 218/S7 applies to late-arriving wizard steps. KiForm supplies its controller to the wizard and leaves step entry focus to the host.

### ki-form landmarks

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Native exposes a named form and a heading within the host's accessibility hierarchy. Banner, main and content information roles belong to the host. |
| S2 | Not applicable | KiForm supplies form structure and has no navigation landmark. |
