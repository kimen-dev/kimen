Feature: Native conversation and composition
  Readers and writers use a native transcript and composer with platform accessibility.

  # S1
  Scenario: A newly added message is announced without moving focus
    Given a person editing a draft outside a transcript
    When an assistant message arrives
    Then the reader receives a polite message announcement
    And focus stays on the draft

  # S2
  Scenario: Accessibility activation opens the requested conversation once
    Given a history containing a conversation named Release notes
    When the reader opens Release notes using assistive technology
    Then the host receives one request identifying Release notes

  # S3
  Scenario: An earlier reply offers a discovery action on touch
    Given a transcript has two assistant replies with named toolbars
    When the reader activates the earlier reply's action disclosure
    Then the earlier reply's toolbar actions become available

  # S4
  Scenario: The host picker supplies attachment byte sizes
    Given a composer accepts CSV files up to 10 bytes
    When the host picker returns a 10-byte file and an 11-byte file
    Then only the 10-byte file is available to send
    And the composer reports that the 11-byte file exceeds the limit

  # S5
  Scenario: Reply completion announces localized Markdown task states
    Given the host supplies localized labels for checked and unchecked Markdown tasks in a streaming reply
    When the assistant reply completes
    Then one announcement reads both tasks with their localized checked and unchecked labels

  # S6
  Scenario: A composed reply announces its host-supplied message
    Given the host supplies an announcement for a streaming composed reply
    When the assistant reply completes
    Then the reader receives the supplied announcement once
