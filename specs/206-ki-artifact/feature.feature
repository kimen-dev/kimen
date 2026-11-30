Feature: ki-artifact inspect an artifact and its versions

  # S1
  Scenario: Code view displays the artifact source
    Given an HTML artifact with source
    When the reader switches to Code
    Then the source appears with line numbers

  # S2
  Scenario: Keyboard changes the artifact version
    Given a three-version artifact with Previous version focused
    When the reader presses Enter
    Then version two is selected and reported

  # S3
  Scenario: The frame names its preview
    Given a titled artifact with a preview URL
    When the frame is read with assistive technology
    Then the artifact region and the sandboxed iframe have names

  # S4
  Scenario: A themed artifact changes its surface
    Given an artifact with a custom background
    When the reader views the artifact
    Then the frame uses the custom background

  # S5
  Scenario: Download reports the current version
    Given the third version of an artifact
    When the reader requests a download
    Then the host receives the title and version

  # S6
  Scenario: Untrusted source remains literal
    Given source text containing markup
    When the reader displays the source
    Then the markup remains text
