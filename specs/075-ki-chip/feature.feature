Feature: Chips expose filters, picked values and contextual actions

  # S1
  Scenario: Activating a filter changes its selection
    Given the "Engineering" filter is unselected
    When the user activates it
    Then the chip shows its selected fill and check
    And the change event reports that it is selected

  # S2
  Scenario: Removing a picked value advances focus
    Given removable recipients "Ana García" and "Luis" in that order
    When the user activates "Remove Ana García"
    Then the remove event identifies Ana's value and the chip disappears
    And focus moves to "Remove Luis"

  # S3
  Scenario: Activating assist runs a contextual action
    Given an "Add to calendar" assist chip
    When the user activates it
    Then the activation event is emitted once

  # S4
  Scenario: Space toggles the focused filter
    Given the "Engineering" filter is focused and selected
    When the user presses Space
    Then the filter becomes unselected

  # S5
  Scenario Outline: Deleting the last chip returns focus to the field
    Given the last recipient's remove button is focused and the entry field is linked
    When the user presses <key>
    Then the recipient is removed and focus returns to the entry field

    Examples:
      | key       |
      | Backspace |
      | Delete    |

  # S6
  Scenario Outline: Arrow shortcuts reorder a chip
    Given "Design" precedes "Engineering" in a reorderable filter group in <direction>
    When the user presses <shortcut> on the focused "Design" chip
    Then "Design" follows "Engineering" and retains focus
    And the new position is announced politely

    Examples:
      | direction | shortcut        |
      | LTR       | Alt+ArrowRight  |
      | RTL       | Alt+ArrowLeft   |

  # S7
  Scenario: Dragging a handle reorders the chips
    Given "Design" precedes "Engineering" in a reorderable group
    When the user drags the "Engineering" handle onto "Design"
    Then "Engineering" precedes "Design" in reading order

  # S8
  Scenario: Filter and input collections expose their roles
    Given a selected "Design" filter in "Team" and a removable chip for "Ana García" in "Recipients"
    When assistive technology reads the collections
    Then "Team" is a named group containing a pressed toggle button
    And "Recipients" is a named list with an item containing "Remove Ana García"

  # S9
  Scenario: Assist exposes a plain button named by its label
    Given an "Add to calendar" assist chip with a leading icon
    When assistive technology reads the chip
    Then it exposes one button named "Add to calendar" without pressed state

  # S10
  Scenario: Disabled chips decline activation
    Given disabled filter, input and assist chips
    When the user tries to activate their controls
    Then selection and membership stay as they were and no surface event is emitted

  # S11
  Scenario: The selected background follows the theme
    Given a theme overrides the selected chip background
    When the user selects "Design"
    Then the selected fill uses the overridden background

  # S12
  Scenario: Two pointer activations reorder chips without dragging
    Given the user has picked up "Engineering" by its handle in a reorderable group
    When the user activates the "Design" handle
    Then "Engineering" precedes "Design" in reading order

  # S13
  Scenario: A consumer can keep a value when removal is cancelled
    Given the application cancels removal of "Ana García"
    When the user activates "Remove Ana García"
    Then the recipient remains and retains focus

  # S14
  Scenario: Dropping a chip in a gap inserts it between its neighbours
    Given "Priority", "Due date" and "Owner" in that order in a reorderable group
    When the user drags the "Owner" pill into the gap after "Priority"
    Then the reading order is "Priority", "Owner", "Due date"

  # S15
  Scenario: Dropping after the last chip appends the dragged chip
    Given "Priority", "Due date" and "Owner" in that order in a reorderable group
    When the user drops "Priority" in the space after "Owner"
    Then the reading order is "Due date", "Owner", "Priority"

  # S16
  Scenario: A drag shows where the chip will be inserted
    Given "Owner" is being dragged in a reorderable group
    When the user drags it to the gap after "Priority"
    Then a visible marker identifies that gap during the drag and clears on release

  # S17
  Scenario: The grip identifies the chip and explains how to reorder it
    Given "Priority" in a reorderable group
    When the user focuses its leading grip
    Then the grip is named "Move Priority"
    And the help describes Alt+Left/Right and pressing one grip followed by another

  # S18
  Scenario: Selection changes the shape and ink of an onmars filter chip
    Given an unselected filter chip in onmars
    When the user selects it
    Then it changes from small button corners to a pill
    And its fill and ink match a selected secondary toggle

  # S19
  Scenario: An application names the remove action in full
    Given a removable chip for "Luis" with a localized remove action name
    When assistive technology inspects the action
    Then it exposes the full localized name once
