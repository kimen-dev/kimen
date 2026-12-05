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

  # S4
  Scenario: Accessible semantics are available before upgrade
    Given a server-rendered status badge labelled "Ready"
    When the page is read with scripts disabled
    Then the accessibility tree includes "Ready"
    And the badge adds no keyboard stop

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

  # S3
  Scenario: A packed Node ESM consumer renders styled HTML
    Given the published Elements package and an ordinary browser entry
    When the server renders a status badge through the typed hydrate export
    Then the response contains the styled badge and its text
    And the browser entry includes zero server-renderer bytes

  # S16
  Scenario: The mixed settings route has a clean and budgeted first response
    Given the production settings route and its clean HTML baseline
    When the server renders the route
    Then all ten components render without diagnostics
    And the response loads the core and rendered tag-sheet closure
    And the component and route HTML stay within five percent of their baselines

  # S17
  Scenario: Late registration preserves edits in the original native fields
    Given a focused edited text field with a selection and a changed checkbox
    When the component runtime upgrades the page
    Then the original fields retain focus, selection, text and checked state
    And form data contains the live values exactly once

  # S18
  Scenario: The App Router response survives both upgrades
    Given an opt-in React server component with an authored slot
    When the browser enhances the server response
    Then React hydrates without recovery and Stencil upgrades the original host and shadow content

  # S19
  Scenario: Boolean attributes have the same meaning on server and browser
    Given controls with absent, empty and false boolean attributes, including a default-on control
    When the page renders and upgrades
    Then the controls keep the same enabled and default states
