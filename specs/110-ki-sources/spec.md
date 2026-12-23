# Feature specification: Sources

**2026-11-30 founder decision (Y8).** Static navigation uses an authored native anchor. Component registration adds the themed layout and keyboard integration.

**2026-11-27 founder decision (F4).** The gate-driven.dev integrator report led to one boolean attribute rule for both builds. An absent attribute uses the property default. A present attribute is true unless its value is exactly `"false"`. The same parsing applies to markup and later writes.

**Issue** #396

**Branch** `feat/396-ki-sources`

**2026-11-29 founder decision (X8).** In onmars, the source count uses the small secondary button's shape, surface and hover layer, a dip when pressed, and a chevron. Material 3 retains the existing native summary appearance. Both themes use the native disclosure interaction.

**2026-12-22 founder review (0.15), replaces the Material 3 sentence of X8.** The native summary read as unstyled in Material 3, so it now uses the same control with Material 3 colours and its button shape.

## User outcome

A reader can check what an answer relied on. Inline citations identify claims,
and a collapsed-by-default source list lets the reader browse the evidence by
title, domain, and optional snippet.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1–S6, S15, S16, S17, S22, S26, S27 | Citation order, disclosure, previews, URL policy, streaming and isolated lists. |
| Keyboard path | S7, S8, S23 | Focus opens the preview, Escape dismisses it, Enter opens the list and focuses the source. |
| Assistive-tech outcome | S9, S24 | Link names, ordered list and axe. |
| Form participation | N/A | The elements display and navigate references. They have no value to submit, validate or reset. |
| Theming | S10–S14, S18–S21, S25 | Semantic overrides, RTL, forced colors, reduced motion, touch density and the onmars and Material 3 summary states. |

**Z6 bug-fix amendment (S27).** Two quick summary activations keep the source list closed after the second activation.

## Interpretations

- **Agent's choice, pending founder confirmation.** Activating a citation opens
  its disclosure and focuses the matching title link, following the fragment
  target in the reference preview. The title link follows the source URL in
  the current context. The citation preserves the source URL for native link
  gestures such as opening in a new tab. The preview contains the title and domain.
- **Agent's choice, pending founder confirmation.** Resolve references within
  the same document or shadow root. Identifiers must be unique in that root.
  Number each list independently, append uncited sources in declaration
  order, and update as an answer streams. Missing references and incomplete
  or disallowed source entries are omitted until they can resolve.
- **Agent's choice, pending founder confirmation.** Trusted markup uses native
  `id` on a source. The catalog also exposes `sourceId` because the guarded
  renderer owns the DOM `id` attribute. `citationRef` is the property behind
  the HTML `ref` attribute so JSX and framework refs remain available.
  Guarded renders scope references to their own surface. This keeps a
  citation from borrowing a URL admitted by another surface’s policy.
- **Agent's choice, pending founder confirmation.** Use the native Popover API
  and Kimen's anchored overlay while the separate Popover element is pending.
  Native anchors supply the link semantics. The link target wraps the smaller
  visible citation pill and scales with list controls under touch density.
- **Agent's choice, pending founder confirmation.** Provide configurable count
  and citation label templates. The components declare no catalog actions.

## Bundle measurements

The comparison uses the merged `origin/main` (`f87e8d8`) and the candidate
with Node 26.5.0 and the same installed dependencies. The baseline is a Git
archive built inside this worktree with the package layout preserved.

| Artifact | Metric | Baseline (bytes) | Candidate (bytes) | Increase (bytes) |
| --- | --- | ---: | ---: | ---: |
| MCP Apps document | Raw | 762207 | 781749 | 19542 |
| MCP Apps document | Gzip level 9 | 179013 | 184243 | 5230 |
| MCP Apps document | Brotli | 143418 | 147120 | 3702 |
| MCP server binary | Raw | 2701229 | 2734395 | 33166 |
| MCP server binary | Gzip level 9 | 514106 | 521978 | 7872 |
| MCP server binary | Brotli | 378389 | 383079 | 4690 |
| Onmars token stylesheet | Size Limit | 13803 | 14073 | 270 |
| Material 3 token stylesheet | Size Limit | 5331 | 5350 | 19 |

The Sources composite measures 5.75 kB marginal and 24.55 kB including the
Stencil runtime. The aggregate allowance in `ki-sources/component.json`
records the measured increases and is pending founder confirmation.

## Gherkin

```gherkin
Feature: Sources
  People can check the evidence behind an answer from the claim itself or
  from an ordered list of named source links.

  # Family: core behavior
  # S1
  Scenario: Repeated citations keep the number of their first occurrence
    Given an answer cites "Methods", "Findings", and then "Methods" again
    And its sources are declared as "Findings", "Methods", and "Appendix"
    When the answer is displayed
    Then its citation markers read 1, 2, and 1
    And opening the list shows "Methods", "Findings", and "Appendix" in that order

  # S2
  Scenario: A source list starts closed and can be expanded
    Given a closed answer cites two sources
    When the person activates "2 sources"
    Then both source links become visible with their domains and any supplied snippets

  # S3
  Scenario: Hover shows a citation preview
    Given a citation refers to "Methods" at "example.org"
    When a mouse pointer rests on the citation
    Then the preview shows "Methods" and "example.org"

  # S4
  Scenario: Unavailable references have no activatable link
    Given one citation refers to a missing source and another refers to a source with a disallowed URL
    When the answer is displayed
    Then neither reference creates a citation link
    And the disallowed source is absent from the list

  # S5
  Scenario: Changes to a streamed answer update its numbering
    Given an answer currently cites "Findings" first
    When an earlier citation to "Methods" is inserted
    Then "Methods" becomes source 1 and "Findings" becomes source 2
    And the list follows the new order

  # S6
  Scenario: An answer's citations do not reorder a different source list
    Given an answer has two source lists with distinct source identifiers
    When citations to the second list are displayed before citations to the first
    Then each list and its citations use their own numbering

  # S15
  Scenario: Guarded answers resolve only the sources in their own surface
    Given two guarded answers in one page use the same reference identifier
    When they are rendered with different permitted source origins
    Then each citation resolves to the source in its own answer
    And a reference without a source on its surface remains unavailable

  # S16
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a sources disclosure
    When an attribute (open) is <write> <moment>
    Then the corresponding property reads <state>

    Examples:
      | write                    | moment                 | state        |
      | absent                   | in the initial markup  | its default  |
      | set to exactly "false"   | in the initial markup  | false        |
      | set to an empty value    | in the initial markup  | true         |
      | set to "true"            | in the initial markup  | true         |
      | set to exactly "false"   | after the first render | false        |
      | set to an empty value    | after the first render | true         |
      | set to "true"            | after the first render | true         |

  # Family: keyboard path
  # S7
  Scenario: Keyboard focus shows and dismisses the citation preview
    Given a citation to "Methods" follows the first focusable control
    When the person tabs to the citation
    Then it has visible focus and shows the preview
    And pressing Escape dismisses the preview while focus stays on the citation

  # S8
  Scenario: Activating the citation takes the person to its named source link
    Given a focused citation to "Methods" belongs to a closed source list
    When the person presses Enter
    Then the list opens and focus moves to the "Methods" source link

  # Family: assistive-tech outcome
  # S9
  Scenario: Citations and the expanded source list expose native semantics
    Given an open list with two sources and a citation to "Methods"
    When assistive technology inspects the answer
    Then the citation is a link named "Source 1: Methods"
    And the open disclosure contains an ordered list of named links
    And the answer has no automated accessibility violations

  # Family: theming
  # S10
  Scenario: A semantic color override repaints a citation marker
    Given an answer whose theme changes the second surface color
    When a citation marker is displayed
    Then its background uses the overridden color

  # S11
  Scenario: Right-to-left reading puts a source number at inline start
    Given an open answer in a right-to-left context
    When its sources are displayed
    Then the number sits to the right of the source title

  # S12
  Scenario: Forced colors preserve the citation link and source card
    Given forced colors mode is active
    When an answer and its open source list are displayed
    Then the citation is visibly underlined and the source card has a visible border

  # S13
  Scenario: Reduced motion preserves immediate access to the preview
    Given the person prefers reduced motion
    When the citation receives keyboard focus
    Then its preview appears without an animation

  # S14
  Scenario: Coarse pointers use the source list without a hover preview
    Given the person uses a coarse pointer with touch density and a closed source list
    When the person taps the citation
    Then the preview stays hidden and the linked source is shown
    And the disclosure and source link provide touch-sized targets

  # Family: core behavior
  # S17
  Scenario: A double-click on the sources summary leaves no text selected
    Given a closed list of sources
    When the reader double-clicks the summary text
    Then the list is closed and no text is selected

  # Family: theming
  # S18
  Scenario: The onmars summary matches a small secondary control
    Given a closed source list in onmars
    When the summary is displayed
    Then it shows the count in a small rounded control with a hairline border
    And a downward chevron is its only disclosure marker

  # S19
  Scenario: The onmars summary responds to the pointer
    Given a closed source list in onmars
    When the reader hovers over the summary
    Then the summary shows a hover layer
    And pressing the summary gives it a slight dip when motion is allowed

  # S20
  Scenario: The onmars summary indicates expansion without motion when requested
    Given a focused onmars summary and a reader who prefers reduced motion
    When the reader presses Enter
    Then the native disclosure opens and keeps its source-count name
    And the chevron points upward immediately

  # S21
  Scenario: Material 3 styles the summary as a small control
    Given a closed source list in Material 3
    When the summary is displayed
    Then it has the Material 3 button shape and a downward chevron
    And the summary shows a hover layer under the pointer

  # S22
  Scenario: The authored link owns navigation
    Given an expanded source list with a direct link named "Study" in a source
    When the reader activates the source card
    Then the authored link opens the study destination

  # S23
  Scenario: The authored link follows the keyboard path
    Given an expanded source list with a direct link named "Study" in a source
    When the reader navigates with the keyboard
    Then Tab reaches the source link once and a citation can focus it

  # S24
  Scenario: The authored link exposes its name and state
    Given an expanded source list with a direct link named "Study" in a source
    When assistive technology reads the navigation
    Then link "Study" has the authored name in the ordered sources

  # S25
  Scenario: The authored link matches the themed link treatment
    Given an expanded source list with a direct link named "Study" in a source
    When the link is displayed in onmars or Material 3
    Then the source card uses the same surface as a generated source link
    And the keyboard focus outline and glow surround the whole source card

  # S26
  Scenario: The authored destination is available before registration
    Given an expanded source list with a direct link named "Study" in a source
    When the page loads without JavaScript
    Then the link is readable and available to follow

  # Family: core behavior
  # S27
  Scenario: Two quick activations leave the source list closed
    Given a closed source list
    When the reader activates its summary twice in quick succession
    Then the source list stays closed after the second activation
```
