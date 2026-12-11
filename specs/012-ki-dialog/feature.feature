Feature: Dialog
  A modal dialog interrupts the page for one focused decision, holds the
  person's attention until it is resolved, and restyles through tokens alone.

  # Family: core behavior
  # S1
  Scenario: Opening the dialog presents it above an inert page
    Given a page with a "Delete account" button that opens a confirmation dialog
    When the user activates the button
    Then the dialog appears above the page and the content behind it is inert

  # S2
  Scenario: A footer action dismisses the dialog
    Given an open dialog whose footer holds a "Cancel" action wired to close it
    When the user activates "Cancel"
    Then the dialog closes and a ki-close event reports a programmatic dismissal

  # S3
  Scenario: Clicking the backdrop does not close the dialog by default
    Given an open dialog without backdrop dismissal enabled
    When the user clicks the backdrop behind the dialog
    Then the dialog stays open

  # S4
  Scenario: Opt-in backdrop dismissal closes the dialog
    Given an open dialog with backdrop dismissal enabled
    When the user clicks the backdrop behind the dialog
    Then the dialog closes and a ki-close event reports a backdrop dismissal

  # S5
  Scenario: Unrecognized markup leaves the dialog at its documented defaults
    Given a dialog declared with an unrecognized attribute and value
    When the page renders
    Then the dialog renders closed with its default appearance

  # S15
  Scenario: Programmatic close reports exactly one close event
    Given an open dialog on a page that counts close events
    When the application closes it programmatically
    Then the dialog closes and exactly one ki-close event reports a programmatic dismissal

  # S19
  Scenario: An Escape dismissal belongs to the opening that accepted it
    Given decision B is opened immediately after Escape dismisses decision A in the same dialog
    When the user confirms decision B once
    Then only decision B is saved, exactly once
    And the Escape notification carries the ID announced when decision A opened

  # S25
  Scenario: The latest open instruction takes effect after a transition settles
    Given a dialog is being presented or dismissed
    When the host changes whether the dialog should be open
    Then the dialog delivers each opening announcement completely before any follow-on action
    And the dialog completes the current transition before applying the latest instruction
    And actions for a retired or unpresented opening have no effect

  # S17
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a dialog
    When an attribute (open and close-on-backdrop) is <write> <moment>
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

  # Family: keyboard path
  # S6
  Scenario: Opening the dialog moves focus into it
    Given a page with a "Delete account" button that opens a confirmation dialog
    When the user activates the button from the keyboard
    Then focus lands inside the dialog with visible focus indication

  # S7
  Scenario Outline: Tab wraps between available actions inside the open dialog
    Given an open dialog with "Close" first and "Delete" last among available actions
    When the user presses <key> from <start>
    Then focus moves to <destination> inside the dialog

    Examples:
      | key       | start    | destination |
      | Tab       | "Delete" | "Close"     |
      | Shift+Tab | "Close"  | "Delete"    |

  # S21
  Scenario: The dialog wraps in sequential tabindex order
    Given actions whose positive tabindex values place them in a different order than their markup
    When the user tabs through the open dialog in either direction
    Then focus follows the sequential tabindex order and wraps between its ends

  # S22
  Scenario: Open shadow roots contribute each available action
    Given actions inside nested open shadow roots in the dialog
    When the user tabs through the open dialog in either direction
    Then focus reaches every available action and wraps between the outermost stops

  # S23
  Scenario: Native player controls are included in the cycle
    Given a native audio or video player at either edge of the dialog's focus order
    When the user tabs through the player in either direction
    Then the player handles traversal of its own controls
    And focus continues inside the dialog after its last stop in that direction
    And focus reaches the player controls again when the cycle wraps into the player

  # S24
  Scenario: An image-map link is included in the cycle
    Given a visible mapped image and its linked area inside the same open shadow root in the dialog
    When the user tabs through the open dialog in either direction
    Then focus reaches the linked area and wraps at the ends of the focus order

  # S8
  Scenario: Escape closes the dialog and returns focus to the opener
    Given a dialog opened from the "Delete account" button
    When the user presses Escape
    Then the dialog closes, the ki-close event reports an Escape dismissal, and focus returns to the "Delete account" button

  # Family: assistive-tech outcome
  # S9
  Scenario: The dialog is exposed as a named modal dialog
    Given an open dialog with heading "Delete account?"
    When the accessibility tree is queried
    Then it exposes a modal dialog whose accessible name is "Delete account?"

  # S20
  Scenario: A short description is exposed alongside the dialog name
    Given a dialog named "Delete account?" with description "This permanently removes the account."
    When the dialog opens
    Then the visible description is associated with the dialog
    And clearing the description leaves the accessible name intact

  # S10
  Scenario: Content behind the open dialog is hidden from assistive technology
    Given an open dialog over a page with a "Settings" navigation link
    When the accessibility tree is queried
    Then the "Settings" link is not exposed while the dialog is open

  # Family: theming
  # S11
  Scenario: A second theme restyles the dialog through tokens alone
    Given a page declaring the material3 theme with an open dialog
    When the page renders
    Then the dialog's appearance resolves from material3 token values

  # S12
  Scenario: The dialog honors a forced dark scheme
    Given an open dialog on a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the dialog's appearance resolves from the dark token values

  # S13
  Scenario: Dialog actions follow the document's writing direction
    Given a right-to-left document with an open dialog holding "Cancel" and "Delete" actions
    When the page renders
    Then the action order and alignment follow the right-to-left direction

  # S14
  Scenario: Reduced motion suppresses open and close transitions
    Given a person whose system requests reduced motion and a theme defining open and close transitions
    When the dialog opens
    Then the dialog appears without motion

  # S18
  Scenario: The compact onmars footer leaves room for the keyboard focus indicator
    Given an open onmars dialog with footer actions and the default spacing
    When the user tabs to a footer action
    Then the footer has 16 px of padding above and below the actions
    And the focused action's outline is fully visible

  # S26
  Scenario: A form inside a dialog keeps its fields' labels and help text start-aligned
    Given a dialog whose body centres its text and a form with an input and a select that have help text
    When the dialog opens
    Then the labels and help text of both fields are aligned to the start
    And the dialog's own description and confirmation text stay centred
