Feature: Web SSR with Declarative Shadow DOM and progressive enhancement
  The initial response exposes meaningful content, styles and semantics.
  Browser enhancement preserves the user's first interaction.

  # S1
  Scenario: L0 content is styled and readable with scripts disabled
    Given a server-rendered status badge labelled "Ready"
    When the page loads with scripts disabled
    Then "Ready" is visible and styled in the badge
    And the page's script sentinel stays unchanged

  # S2
  Scenario: The server renderer delivers both shadow representations
    Given a server fixture containing a status badge
    When the renderer serializes it in either supported mode
    Then the output includes the badge, component CSS and its slotted text
    And it uses the requested shadow representation

  # S3
  Scenario: A packed consumer can render through the server-only entry
    Given the packed Elements package and a Node ESM consumer
    When the consumer renders a page through the typed hydrate export
    Then the response contains initial styled component HTML
    And the consumer's browser bundle contains zero bytes of the server renderer

  # S4
  Scenario: Accessible semantics are available before upgrade
    Given a server-rendered status badge labelled "Ready"
    When the page is read with scripts disabled
    Then the accessibility tree includes "Ready"
    And the badge adds no keyboard stop

  # S5
  Scenario: Native disclosure provides the L1 keyboard path
    Given a closed disclosure named "Details" with scripts disabled
    When the user activates its summary with the keyboard
    Then "Details" is expanded and its content is readable
    And an open peer in the same exclusive group closes

  # S6
  Scenario: A same-tree invoker opens a native overlay
    Given a native overlay and its labelled invoker in the same tree
    When the user activates the invoker with scripts disabled
    Then the overlay opens with its name and intended modal or nonmodal behavior
    And the applicable native dismissal and return-focus paths are available

  # S7
  Scenario: A supported fallback keeps overlay content reachable
    Given an essential overlay whose native invoker is unavailable
    When the user follows its fallback action with scripts disabled
    Then the content is reachable through an inline disclosure or real destination

  # S8
  Scenario: L2 retains a useful native action and L3 retains readable state
    Given a limited interactive widget and a widget whose core action needs JavaScript
    When the page loads with scripts disabled
    Then the limited widget provides its documented usable native fallback
    And the other widget shows its readable state and explains the unavailable capability

  # S9
  Scenario: Native form ownership works before upgrade
    Given a valid native field named "topic" with value "Kimen" and scripts disabled
    When the user submits the form
    Then the request contains one topic entry with value "Kimen"

  # S10
  Scenario: The native field enforces validity before upgrade
    Given an empty required native field named "topic" and scripts disabled
    When the user attempts to submit the form
    Then the browser identifies the invalid field and blocks submission

  # S11
  Scenario: Reset restores the authored native defaults
    Given a native form whose text and checked values have changed since first paint
    When the user resets the form
    Then the native fields restore their authored text and checked defaults

  # S12
  Scenario: Late upgrade adopts a native field without losing the first edit
    Given the user has focused a text field, changed its value and selected text before registration
    When the matching client runtime upgrades the form
    Then the same field retains focus, selection and the dirty value
    And the live FormData retains the edited value and the changed checked state exactly once

  # S13
  Scenario: Delayed and ordinary upgrade preserve static first paint
    Given a styled server-rendered badge on a page with a native link
    When the page hydrates normally or after the user follows the link
    Then the same rendered badge keeps its content and appearance
    And the delayed run retains the link destination

  # S14
  Scenario: Hydrate diagnostics prevent a successful server response
    Given the server renderer returns HTML together with a diagnostic
    When the server checks the render result
    Then the render is rejected with the diagnostic available to the caller

  # S15
  Scenario: The probe measures like-for-like output
    Given isolated production builds with and without the hydrate target
    When the probe measures the server, client and one- and twenty-instance HTML
    Then it reports raw, gzip and Brotli bytes and their comparable deltas
    And it records render diagnostics alongside measurements

  # S16
  Scenario: An SSR budget breach requires a decision
    Given a candidate release exceeds an approved SSR ceiling or repeat-fixture tripwire
    When release evidence is reviewed
    Then promotion is held for measured alternatives or a founder-approved budget change

  # S17
  Scenario: First paint and upgrade are verified across supported browsers
    Given the current and previous stable Chromium, Firefox and Safari releases
    When the release candidate is verified
    Then the initial and upgraded contracts pass on each supported browser
    And each declared fallback passes the equivalent acceptance checks

  # S18
  Scenario: Release evidence links the packed candidate to the public contract
    Given a release candidate advertising web SSR
    When its release evidence is checked
    Then the packed export, browser matrix, accessibility, visuals and budgets have passing evidence
    And required fixtures show no framework recovery, lost first interaction or duplicate action
