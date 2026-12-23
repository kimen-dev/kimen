Feature: ki-copy-button copies text and confirms the result in place
  A person can copy a link, token or code with a compact or labelled button.

  # S1
  Scenario: Copy an explicit value
    Given a copy button with the value "https://kimen.dev/i/4f9a"
    When the person activates the button
    Then the clipboard receives "https://kimen.dev/i/4f9a"
    And a ki-copy event reports that exact value

  # S2
  Scenario: Copy the current value of a referenced field
    Given a copy button with a fallback value and a reference to the "Invite token" field
    And the field now contains "fresh-token"
    When the person activates the button
    Then the clipboard receives "fresh-token" instead of the fallback

  # S3
  Scenario: Copy formatted text from a referenced element
    Given a copy button references a code sample without a string value
    When the person activates the button
    Then the clipboard receives the sample text with its whitespace intact

  # S4
  Scenario: Report a failed copy
    Given the clipboard refuses writes or the button cannot resolve its source
    When the person activates the button
    Then the polite status says "Couldn't copy"
    And a ki-copy-error event reports the failure

  # S5
  Scenario Outline: Copy using the keyboard
    Given the "Copy token" button is focused
    When the person presses <key>
    Then the clipboard receives the token once
    And the button retains focus

    Examples:
      | key   |
      | Enter |
      | Space |

  # S6
  Scenario Outline: Confirm copying without changing the button name or position
    Given a <presentation> copy button named "Copy token"
    When copying succeeds
    Then the polite status says "Copied"
    And the check glyph appears in the same space as the copy glyph
    And the button keeps its accessible name and position

    Examples:
      | presentation |
      | icon-only    |
      | labelled     |

  # S7
  Scenario: Clear the transient confirmation
    Given the copy button shows its check with a feedback duration of 1500 milliseconds
    When 1500 milliseconds pass after the copy succeeds
    Then the copy glyph returns
    And the polite status clears

  # S8
  Scenario: Copy inside a form
    Given a form with a copy button and an invitation field
    When the person activates the copy button
    Then the invitation is copied and the form remains unsubmitted
    And the copy button contributes no form data

  # S9
  Scenario: Recolor the confirmation with semantic tokens
    Given the theme reassigns its high-emphasis success text token
    When copying succeeds
    Then the check glyph uses the reassigned color

  # S10
  Scenario: Dispatch a declared catalog action after a successful copy
    Given a guarded surface renders a copy button with a declared action
    When the person successfully copies its value
    Then the surface dispatches that action once

  # 2026-11-30 founder amendment (Y9)
  # S11
  Scenario Outline: A copy button uses quaternary by default
    Given an <theme> page with a copy button without a variant and a quaternary button
    When the person compares the buttons at rest and while hovering each one
    Then both buttons use the same foreground, fill, border and shadow at each state

    Examples:
      | theme      |
      | onmars     |
      | material3  |

  # S12
  Scenario: A copy button can start with a custom icon and still show feedback
    Given a copy button configured with a route icon
    When the person copies the path successfully
    Then the route icon gives way to the success check

  # S13
  Scenario: Copy the current value through the application clipboard writer
    Given a copy button with a value and an application-supplied clipboard writer
    When the reader activates Copy
    Then the supplied writer receives the exact value once
    And the copy control confirms success once

  # S14
  Scenario: Report an application clipboard failure
    Given a copy button whose application clipboard writer fails
    When the reader activates Copy
    Then the control announces the failure and reports it once
    And the browser clipboard receives no write

  # S15
  Scenario: The outline variant looks like the outline button
    Given an outline copy button beside an outline button
    When both render
    Then they share the transparent fill and the visible border
