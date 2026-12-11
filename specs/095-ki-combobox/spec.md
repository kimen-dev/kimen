# Searchable single and multiple choice

**2026-11-27 founder decision (F4).** The gate-driven.dev integrator report led to one boolean attribute rule for both builds. An absent attribute uses the property default. A present attribute is true unless its value is exactly `"false"`. The same parsing applies to markup and later writes.

**Branch** `feat/375-ki-combobox`  
**Issue** #375  
**Design source** Kimen design system, Components → Proposed → Combobox

People can narrow a list by typing, choose an available option, and optionally enter a new value. A multiple-choice field shows each committed value as a removable tag. The [component contract](contracts/combobox-contract.md) describes the API, event details and form behavior.

## Interpretations

- **Agent's choice, pending founder confirmation.** Local filtering compares case-insensitively against trimmed option labels. Contains and starts-with emphasize the first match in bold. Server search receives the raw query. A free-entry offer trims the query and excludes exact case-insensitive matches against labels or values and values already chosen.
- **Agent's choice, pending founder confirmation.** Typing changes the query independently of the committed selection. Single selection closes the list and shows the option label, while multiple selection keeps the list available and clears the query. Escape first closes and then clears a query or single selection. Tab or pointer dismissal restores the single selection's label and discards pending text.
- **Agent's choice, pending founder confirmation.** The first enabled option becomes active when ArrowDown opens the list, and the last when ArrowUp opens it. Navigation skips disabled options and stops at the ends. Multiple selection toggles choices in the list.
- **Agent's choice, pending founder confirmation.** Multiple form values submit as repeated entries in selection order. A selected value stays committed while results are refreshed, and its most recent label remains available. Form reset restores the initial value.
- **Agent's choice, pending founder confirmation.** The option description is an optional property and the start content uses a named slot on the authored option. Tags use internal markup and native remove buttons. The list uses a CSS-anchored manual popover through the shared overlay utility. An inset edge identifies selected rows. The field leaves the input free of decorative glyphs, and tag buttons use the registered remove glyph.
- **Agent's choice, pending founder confirmation.** A2UI lists above fifteen options switch to Combobox in both supported protocol versions. Short mutually exclusive lists use radio groups and short multiple-selection lists use checkbox groups. An unlabeled multiple-selection picker uses the accessible fallback.
- **Agent's choice, pending founder confirmation.** The component reports query and selection through separate composed DOM events. The DOM uses `ki-input` for query edits and the native `change` event name for selection, consistent with form wrappers. The catalog lists both events and encodes multiple initial values as a JSON array string in the scalar `value` attribute. English UI messages are overridable templates.
- **Confirmed by the founder on 2026-11-21 (`154-action-per-event`).** The catalog designates selection (`change`) as the event a binding by name fires.

- **Agent's choice, pending founder confirmation.** The API declaration uses the gate's major classification for changes to Stencil's exported loader namespaces. The component's standalone size stays within the standard limits. Its MCP bundle allowances record the measured increase against `a362db8` with the same installed dependencies.

For implicit form submission, Enter resolves matches among the eligible
results for the query. An exact label takes priority. With `filter="none"`,
an exact value can resolve the query when no label matches.

## Scenario family coverage

| Family | Scenarios |
| --- | --- |
| Core behavior | S1–S4, S18, S19, S24, S25 |
| Keyboard path | S5–S7, S22 |
| Assistive-tech outcome | S8–S9, S26 |
| Form participation | S10–S12, S20–S23 |
| Theming | S13–S17 |

## Gherkin scenarios

```gherkin
Feature: Searchable single and multiple choice
  People can search authored options and optionally add their own choices.

  # S1
  Scenario Outline: Typing filters the available choices
    Given "Ana Ruiz", "Anabel Soto" and "Juan Antón" are available with the <filter> filter
    When the user types "AN"
    Then <count> matching options are shown
    And the field reports "AN" as the current query

    Examples:
      | filter      | count |
      | contains    | 3     |
      | starts-with | 2     |
      | none        | 3     |

  # S2
  Scenario: Choosing a search result commits its value and shows its label
    Given the user is searching for an assignee and "Ana Ruiz" is available
    When the user chooses "Ana Ruiz"
    Then the field shows "Ana Ruiz" and reports the selected value "ana"
    And the choices close

  # S3
  Scenario: Free entry makes a new removable choice
    Given a multiple-choice field allows free entry and the user has typed " search "
    When the user chooses "Add “search”"
    Then a removable tag labeled "search" appears
    And the selected values include "search" and the query is empty

  # S4
  Scenario: Loading replaces the search results
    Given a user is waiting for a server search with the choices open
    When the application marks the field as loading
    Then a labeled loading indicator is shown in place of the available choices

  # S5
  Scenario: Arrow navigation skips unavailable choices and Enter chooses
    Given "Ana Ruiz" is available after an unavailable choice
    When the user navigates from the closed field with ArrowDown and accepts with Enter
    Then "Ana Ruiz" is chosen
    And focus stays in the text field

  # S6
  Scenario: Escape closes an open list before clearing the query
    Given a user has typed "An" and the choices are open
    When the user presses Escape twice
    Then the first press closes the choices and preserves "An"
    And the second press clears the field

  # S7
  Scenario: Backspace at an empty query removes the last choice
    Given "bug" and "search" are chosen in a multiple-choice field with an empty query
    When the user presses Backspace in the text field
    Then only "bug" remains chosen

  # S8
  Scenario: A named field reports its active choice and result count
    Given an assignee field with three available choices
    When a keyboard user opens the choices with ArrowDown
    Then the field exposes its name, expanded state and controlled listbox
    And it exposes the active option while focus stays in the text field
    And a polite status reports "3 results"

  # S9
  Scenario: Each selected tag exposes a named removal control
    Given "bug" is chosen in a multiple-choice field
    When the user activates "Remove bug"
    Then the tag disappears and the field reports the empty selection
    And focus returns to the text field

  # S10
  Scenario: Multiple choices submit under the same form name
    Given "bug" and "search" are chosen in a field named "labels"
    When the form is submitted
    Then the submitted values for "labels" are "bug" and "search" in order

  # S11
  Scenario: A required field needs a committed choice
    Given a required field has a typed query and no chosen value
    When the form validates
    Then the field reports a missing value

  # S12
  Scenario: Form reset restores the starting selection
    Given a form field started at "ana" and has since changed
    When the form resets
    Then the chosen value is "ana" and the field displays "Ana Ruiz"

  # S13
  Scenario: Theme tokens style the choices and active row
    Given a theme assigns custom listbox and active option colors
    When a user opens the choices with ArrowDown
    Then the listbox and active option use the assigned colors

  # S14
  Scenario: Forced colors preserve the active option affordance
    Given forced colors are active
    When the user navigates the open choices
    Then the active option has a visible outline

  # S15
  Scenario: Reduced motion keeps the pending search readable
    Given reduced motion is preferred and a search is pending
    When the user opens the choices
    Then the loading label is visible and the spinner respects reduced motion

  # S16
  Scenario: Right-to-left choices align to the field's inline start
    Given a field in a right-to-left region
    When the user opens the choices
    Then the listbox aligns to the field's right edge

  # S17
  Scenario: Touch density keeps selection and removal targets usable
    Given a multiple-choice field in a coarse-pointer region with touch density
    When the user opens the choices
    Then the field and active controls provide at least 24 pixel targets

  # S18
  Scenario: A long A2UI choice list uses a searchable field
    Given an A2UI ChoicePicker with sixteen options
    When the adapter translates it
    Then the output exposes each option in a searchable field
    And multiple selection preserves all supplied values when requested

  # S19
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a combobox
    When an attribute (disabled and required) is <write> <moment>
    Then the corresponding property reads <state>

    Examples:
      | write                    | moment                 | state        |
      | absent                   | in the initial markup  | its default  |
      | set to exactly "false"   | in the initial markup  | false        |
      | set to an empty value    | in the initial markup  | true         |
      | set to "true"            | in the initial markup  | true         |
      | set to exactly "false"   | after the first render | false        |
      | set to an empty value    | after the first render | true         |
      | set to "true"            | after the first render | true         |

  # S20
  Scenario Outline: Enter resolves the query before implicit form submission
    Given a form with a selected option and an uncommitted <query> in its combobox
    When the user presses Enter without an active suggestion
    Then the editor displays <display>
    And the form submits <selection>

    Examples:
      | query                                         | display                      | selection                  |
      | exact match for another option                | that option's label          | that option's value        |
      | text from an editable custom field            | the trimmed custom text      | the custom value           |
      | invalid text in a restricted field            | the selected option's label  | the selected value         |
      | exact match for a new tag                     | an empty query and both tags | both tag values            |
      | visible label with a conflicting option value | the visible option's label   | the visible option's value |
      | exact option value in unfiltered results      | that option's label          | that option's value        |
      | a value hidden by the local filter            | the selected option's label  | the selected value         |

  # S21
  Scenario Outline: An unresolved remote query keeps the current selection on Enter
    Given a form with a selected option and a pending query with its suggestions <visibility>
    When the user presses Enter
    Then the editor keeps the typed query and the committed selection
    And the form stays unsubmitted

    Examples:
      | visibility |
      | open       |
      | dismissed  |

  # S22
  Scenario: Holding Enter selects a suggestion once
    Given a form with a highlighted Combobox suggestion
    When the person holds Enter to choose the suggestion
    Then the Combobox commits the highlighted option once
    And the form waits for a new press before submitting

  # S23
  Scenario: A committed choice notifies native form listeners
    Given a person has entered a query but has not chosen an option
    When the person chooses Ana Ruiz
    Then the form receives one input event followed by one change event for Ana Ruiz

  # S24
  Scenario: A chosen option remains tinted while navigating
    Given a multiple combobox with Ana Ruiz selected
    When the user highlights Juan Antón
    Then the chosen row for Ana Ruiz remains visibly selected

  # S25
  Scenario: Chosen options carry a check and the active option a ring
    Given a multiple combobox with Ana Ruiz selected
    When the user highlights Juan Antón
    Then Ana Ruiz shows a check at the end of its row and Juan Antón shows the focus ring
    And neither state depends on colour alone

  # S26
  Scenario: A hidden label still names the field
    Given a combobox labeled "Assignee" with help text "Search by name" whose label is hidden
    When the accessibility tree is queried
    Then it exposes the field named after its label
    And the label is out of view while the help text stays visible
```

## Amendment (2026-12-11)

`label-hidden` is an optional boolean attribute, off by default, with the
same behaviour as on `ki-input`. It removes the label from view while it
stays rendered, so it remains the field's accessible name. Help and error
text keep their usual visibility. S26 covers it; it adds no keyboard,
form-participation or theming behaviour.
