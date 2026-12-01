Feature: ki-file-card recognize and act on an attached file

  # S1
  Scenario: Read attachment identity and size
    Given a CSV attachment named q3-runs.csv with 1468006 bytes
    When the reader views the attachment
    Then the name, CSV type and 1.5 MB size are visible

  # S2
  Scenario: Remove an attachment by keyboard
    Given the Remove q3-runs.csv control has focus
    When the reader presses Enter
    Then one remove request identifies q3-runs.csv

  # S3
  Scenario: Expose upload progress
    Given q3-runs.csv is uploading
    When its progress reaches 64 percent
    Then a named progress indicator and polite status expose 64 percent

  # S4
  Scenario: Show the upload failure
    Given recording.mov is uploading with an application-supplied error
    When the upload fails
    Then a polite status exposes the error

  # S5
  Scenario: Retheme the file surface
    Given a file card with an overridden enclosure background
    When the reader views the file
    Then the enclosure uses the assigned background
