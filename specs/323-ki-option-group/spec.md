# Option groups, end content, separators and a footer in ki-select

A list of choices often needs more than a flat run of rows: a picker of
chapters groups its options under headings, a picker of models shows a status
word at the end of each row, and either may close with a rule and a footnote.
Before this contract those lists were built by hand. `ki-select` now takes
them declaratively, and the existing flat list does not change.

## Surface

- **`ki-option-group`** (new, data-only like `ki-option`): `label` names the
  group. Its children are `ki-option` and `ki-divider`. The select paints the
  group; the element itself never renders.
- **`ki-option` `end` slot** (new): a status word or badge shown after the
  label, mirroring the `start` slot. It is decorative for the row's name and
  is exposed as the option's description, so the name stays the label.
- **`ki-divider`** between `ki-option` or `ki-option-group` children of a
  `ki-select`: a rule in the list, decorative to assistive technology.
- **`slot="footer"`** on `ki-select` (new): a short note below the options.
  It is not an option and is not focusable. The combobox reads it as part of
  its description.
- Parts on `ki-select`: `group`, `group-label`, `separator`, `footer` and
  `option-end`.
- Tokens: `--ki-option-group-label-*` (heading ink, type and padding),
  `--ki-option-end-*` (end ink and type) and `--ki-select-separator-*`,
  `--ki-select-footer-*`. Their defaults reuse the existing secondary ink,
  caption type and spacing, so a list without these children looks the same.

## Pattern

The list follows the WAI-ARIA listbox pattern: the combobox trigger keeps
focus and points at the active option with `aria-activedescendant`. A group is
a `role="group"` named by its heading and holds only options. A heading is
not an option and is never highlighted. Separators and the footer are
decorative and hidden from the accessibility tree inside the listbox; the
footer text reaches assistive technology through the trigger's
`aria-describedby`. Typeahead, Home, End and the arrow keys run over the
options only, in document order.

`ki-combobox` has its own listbox code and does not share this one. It keeps
its flat list and ignores `ki-option-group`; grouping it is a separate change.

## Source components

The heading derives from `ki-menu-group`'s label (secondary ink, caption
type). The separator derives from `ki-divider`'s rule. The end content derives
from the option `description` ink.

## Scenario family coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S3, S5, S7, S9, S10, S13 | |
| Keyboard path | S4, S5 | |
| Assistive-tech outcome | S2, S8, S11 | |
| Form participation | S6 | |
| Theming | S12 | |

## Native applicability

Native components are real native views (Art. XII). The groups, end content,
separators and footer are rendered by the native select modal. The native
matrix sections `ki-option-group`, `ki-select option lists` and
`ki-option end content` in `281-react-native-form-composites` list every
scenario.

## Gherkin

```gherkin
Feature: Select lists with groups, end content, separators and a footer
  A select can group its options under headings, show a status word or badge
  at the end of an option, separate options with a rule and carry a note below
  the list. Choosing, typeahead and the submitted value work as before.

  # S1
  Scenario: Options sit under their group heading
    Given a select labeled "Chapter" with the groups "Part one" and "Part two"
    And "Part one" holds "Introduction" and "Scope" and "Part two" holds "Method"
    When the user opens the list
    Then each heading shows above its own options

  # S2
  Scenario: A group is announced as a group with its name
    Given the open "Chapter" select with the groups "Part one" and "Part two"
    When assistive technology reads the list
    Then it exposes the groups "Part one" and "Part two", each holding its own options

  # S3
  Scenario: A group heading cannot be chosen
    Given the open "Chapter" select with no selection and the group "Part one"
    When the user activates the heading "Part one"
    Then no option is selected and the list stays open

  # S4
  Scenario: The arrow keys skip group headings
    Given the open "Chapter" select with "Scope" highlighted, the last option of "Part one"
    When the user presses the down arrow key
    Then "Method", the first option of "Part two", is highlighted

  # S5
  Scenario: Typeahead finds an option in any group
    Given the closed "Chapter" select with the groups "Part one" and "Part two"
    When the user types "Me"
    Then the list opens with "Method" highlighted

  # S6
  Scenario: Choosing an option in a group submits its value
    Given a form with a "Chapter" select named "chapter" whose option "Method" has the value "method"
    When the user chooses "Method" and submits the form
    Then the submitted form data contains "chapter" with value "method"

  # S7
  Scenario: End content shows after the label
    Given a "Model" select whose option "Model A" has the end content "connected"
    When the user opens the list
    Then the row shows "Model A" followed by "connected"

  # S8
  Scenario: End content never becomes part of the option's name
    Given a "Model" select with "Model A" chosen and the end content "connected"
    When assistive technology reads the open list
    Then the option is named "Model A" and described by "connected"
    And the closed select shows "Model A" as its value

  # S9
  Scenario: A divider separates options without becoming one
    Given a "Model" select with a divider between "Model A" and "Model B"
    When the user opens the list
    Then a rule shows between the two options and the list exposes only two options

  # S10
  Scenario: A footer note shows below the options
    Given a "Model" select with the footer note "Draft models are not billed"
    When the user opens the list
    Then the note shows below the last option

  # S11
  Scenario: The footer is read with the select and never as an option
    Given the open "Model" select with two options and the footer note "Draft models are not billed"
    When the user presses the down arrow key past the last option
    Then the highlight stays on the last option and the note is the select's description

  # S12
  Scenario: Reassigning the group label token restyles the heading
    Given a page themed with --ki-option-group-label-fg set to "#7a1fa2"
    And a "Chapter" select with the group "Part one"
    When the user opens the list
    Then the heading "Part one" renders in "#7a1fa2"

  # S13
  Scenario: Without scripts the groups fall back to a native select
    Given a page with a "Chapter" select with the groups "Part one" and "Part two"
    When the page renders without scripts
    Then the native fallback select lists the options inside the groups "Part one" and "Part two"
```
