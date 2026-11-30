# Inspect an artifact and its versions

## Derived from

The outer frame derives from `ki-card` and the type tile from `ki-icon-button`. Controls use `ki-segmented-control`, `ki-copy-button` and `ki-icon-button`. Source uses `ki-code-block`.

## API decisions

`srcdoc` is source text and is displayed literally. Use the preview slot for trusted application content or an HTTPS `src` for a sandboxed external preview. The host supplies version content after `ki-version-change`. Copy, download and open are reported as `ki-` events.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1, S5, S6 | Inspection and component actions. |
| Keyboard path | S2 | Native or inherited keyboard interaction. |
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
```
