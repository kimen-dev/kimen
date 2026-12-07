Feature: Review suggestions and keep writing history

  # S1
  Scenario: An accepted rewrite is added to history
    Given an editor and a proposed rewrite
    When the writer accepts the rewrite
    Then the editor contains the rewrite and can return to the original

  # S2
  Scenario: A keyboard shortcut returns to the previous version
    Given the editor has two versions and the newest is focused
    When the writer presses Ctrl+Shift+Z
    Then the previous text is restored

  # S3
  Scenario: Writing marks the editor busy and offers Stop
    Given an attached editor
    When the host starts writing
    Then the editor exposes its busy state and Stop is reachable

  # S4
  Scenario: Rejecting a suggestion preserves the editor text
    Given an editor and a proposed rewrite
    When the writer rejects the rewrite
    Then the editor text remains unchanged and the suggestion is dismissed

  # S5
  Scenario: Choosing a length or tone requests that action
    Given the writing actions are available
    When the writer chooses "Make it shorter"
    Then the host receives the action and current editor text

  # S6
  Scenario: Rewrite comparisons expose both versions as text
    Given a rewrite containing angle brackets
    When the writer reviews the comparison
    Then the original and rewrite appear as labeled literal text

  # S7
  Scenario: The toolbar follows its theme token
    Given a writing assistant toolbar
    When the page changes the toolbar surface token
    Then the toolbar displays the new surface colour

  # S8
  Scenario: A late rewrite stays with its original draft
    Given an outstanding rewrite request and a different attached editor
    When the first editor’s response arrives
    Then the comparison stays closed and the new editor keeps its draft

  # S9
  Scenario: The suggestions list has an accessible menu name
    Given the editor offers writing suggestions
    When the user opens the writing assistant
    Then assistive technology announces the suggestions as the "Writing assistant" menu
    And the editor has no prohibited naming attributes

  # S10
  Scenario: An accepted rewrite discloses its provenance
    Given the assistant has applied an accepted rewrite
    When the writer opens Generated
    Then the named provenance popover explains the source of the text
