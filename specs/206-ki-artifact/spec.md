# Inspect an artifact and its versions

## Derived from

The outer frame derives from `ki-card` and the type tile from `ki-icon-button`. Controls use `ki-segmented-control`, `ki-copy-button` and `ki-icon-button`. Source uses `ki-code-block`.

## API decisions

### Amendment (2026-11-30)

`srcdoc` supplies literal Code content and an inline HTML Preview. Inline HTML renders in an iframe with an empty sandbox and a leading Content Security Policy of `default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:`. Preview is available for inline HTML, an absolute credential-free HTTPS `src`, or application-authored content in the preview slot. The guarded catalog also enforces allowed URL origins for `src`.

`ki-version-change` requests a revision. The host supplies its content and commits it by setting `version` in the same update or after the content. The displayed revision remains stable while the request is pending. Copy snapshots the displayed heading, kind, version and source at activation. Download and open report the displayed revision.

Optional `subtitle` describes the source under the heading. The `before-download` and `after-download` slots accept labelled host controls beside the existing download action.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1, S5, S6, S7, S8, S9, S10, S12, S13, S14 | Inspection and component actions. |
| Keyboard path | S2, S11 | Native or inherited keyboard interaction. |
| Assistive-tech outcome | S3 | Named structure and axe. |
| Form participation | N/A | A viewer has no form value to submit, validate or reset. |
| Theming | S4 | The frame responds to a token override. |

```gherkin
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
```
