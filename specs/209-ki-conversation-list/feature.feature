Feature: ki-conversation-list find and manage previous conversations

  # S1
  Scenario: History shows recent and pinned conversations
    Given a pinned conversation and a current conversation updated today
    When the reader opens the history
    Then Pinned and Today contain their respective conversations

  # S2
  Scenario: Search narrows the history
    Given conversations named Release notes and Chart review
    When the reader searches for chart
    Then only Chart review remains

  # S3
  Scenario: Open a conversation by keyboard
    Given the Chart review history control has focus
    When the reader presses Enter
    Then an open request identifies Chart review

  # S4
  Scenario: Expose the current place and named row controls
    Given Release notes is the current conversation
    When the reader explores the history landmark
    Then Release notes is marked current and has a separately named options control

  # S5
  Scenario: Commit a new name in place
    Given the Release notes name is being edited to Release draft
    When the reader presses Enter
    Then a rename request identifies the conversation and the new title

  # S6
  Scenario: Require confirmation before deletion
    Given the Delete action for Release notes has opened confirmation
    When the reader approves the confirmation
    Then one deletion request identifies Release notes

  # S7
  Scenario: Retheme the history surface
    Given a history with an overridden enclosure background
    When the reader views the history
    Then the enclosure uses the assigned background

  # S8
  Scenario: A current conversation with a destination opens as a link
    Given a read-only history whose current conversation has a host-supplied destination
    When the reader activates the focused current link
    Then the destination opens and the row is marked current
    And conversations without destinations still offer an open button

  # S9
  Scenario: A row shows optional metadata with its title
    Given Release notes has metadata "4 Dec · Ada" and Chart review has no metadata
    When the reader views the history
    Then "4 Dec · Ada" appears under Release notes and is available to assistive technology
    And Chart review still shows its title

  # S10
  Scenario: A focused row keeps focus when its destination changes
    Given a focused Release notes row
    When the application adds or removes its destination
    Then keyboard focus stays on the Release notes row
