Feature: ki-checkpoint confirm restoration of a conversation checkpoint

  # S1
  Scenario: Show the restore point between messages
    Given a checkpoint named Before edits at 14:02
    When the reader reaches the checkpoint
    Then the name and time are visible between the messages

  # S2
  Scenario: Approve restoration with the keyboard
    Given the Restore control for checkpoint c42 has focus
    When the reader completes its confirmation by keyboard
    Then one restore request identifies c42

  # S3
  Scenario: Cancel without requesting restoration
    Given a checkpoint confirmation is open
    When the reader cancels the confirmation
    Then the restore request is withheld and focus returns to Restore

  # S4
  Scenario: Expose a named separator
    Given a checkpoint named Before edits
    When the reader explores the conversation
    Then the separator exposes the name Before edits

  # S5
  Scenario: Retheme the checkpoint text
    Given a checkpoint with an overridden foreground
    When the reader views the checkpoint
    Then the label uses the assigned foreground
