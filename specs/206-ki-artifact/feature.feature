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
    Then version two is requested and announced when the host commits its content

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

  # S7
  Scenario: Inline HTML previews in isolation
    Given an artifact with inline HTML
    When the reader opens Preview
    Then the named sandboxed frame applies the inline resource policy before the supplied HTML

  # S8
  Scenario: Preview requires preview content
    Given an artifact with no usable preview content
    When the reader views the artifact
    Then the Preview option is unavailable

  # S9
  Scenario: Copy remains attached to its displayed revision
    Given a revision request while the previous revision is still displayed
    When the reader copies its source
    Then the copy and its report identify the displayed revision at activation

  # S10
  Scenario: The guard limits external previews to HTTPS
    Given a catalog spec with an HTTP preview URL
    When the host validates the spec
    Then the preview URL is rejected

  # S11
  Scenario: Revision endpoints preserve keyboard focus
    Given a focused revision button that reaches an endpoint
    When the host commits that revision
    Then focus is on the other revision control

  # S12
  Scenario: Revision arrows follow the reading direction
    Given a middle revision is displayed in a right-to-left artifact
    When the person reads the revision controls
    Then Previous points right and Next points left

  # S13
  Scenario: Neighbouring revision actions have distinct touch targets
    Given a middle revision is displayed in a narrow touch layout
    When the person taps near the inside edge of Previous
    Then the artifact requests the earlier revision

  # S14
  Scenario: Source metadata and host actions appear beside Download
    Given a chart artifact with a subtitle and adjacent host actions
    When the artifact is displayed
    Then the subtitle and the labelled host actions are available in the header
