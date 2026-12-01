Feature: Resize two panes with ki-split-panel

  # S1
  Scenario: Resize with a captured pointer
    Given a ticket split with limits of 30 and 70 percent
    When the reader drags the handle past the maximum
    Then the start pane stops at 70 percent and the committed ratio is reported

  # S2
  Scenario: Reach a limit by keyboard
    Given a focused horizontal split handle
    When the reader presses End
    Then the start pane grows to the configured maximum

  # S3
  Scenario: Expose the primary pane and ratio
    Given a split labeled Resize ticket list
    When assistive technology inspects the handle
    Then the focusable separator exposes its name, orientation, current value and controlled pane

  # S4
  Scenario: Reassign the grip ink
    Given a split panel with its grip ink overridden
    When the reader views the handle
    Then the grip uses the reassigned ink

  # S5
  Scenario: Collapse and restore from the handle
    Given a focused handle with the start pane collapsed from 40 percent
    When the reader presses Enter
    Then the start pane is visible again at 40 percent

  # S6
  Scenario: Resize or change pane visibility without dragging
    Given a split panel with a resize menu on its separator
    When the reader selects a position or a pane action by click or tap
    Then the split moves to that position or collapses or restores the chosen pane
    And the resulting split is reported
