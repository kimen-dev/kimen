Feature: Card
  A card groups related content — media, header, body and footer — on one
  distinct surface that any brand restyles through tokens alone. A card may
  also offer a primary action while its inner controls remain independent.

  # Family: core behavior
  # S1
  Scenario: A card presents its regions in reading order
    Given a card with an image, the header "Monthly report", body text and a footer holding a "Download" button
    When the page renders
    Then the image leads, the header precedes the body and the footer closes the card

  # S2
  Scenario: Absent regions leave no empty space
    Given a card holding only the body text "Storage is almost full"
    When the page renders
    Then only the body is rendered, with no space reserved for the other regions

  # S3
  Scenario: Unknown attribute values fall back to the default appearance
    Given a card declared with an unrecognized variant attribute copied from another design system
    When the page renders
    Then the card renders its content with the default card appearance

  # S8
  Scenario: The card leaves its content's events untouched
    Given a passive card whose footer holds a button labeled "Download" on a page that counts activations
    When the user clicks the button
    Then the page observes exactly one activation

  # Family: keyboard path
  # S4
  Scenario: A passive card leaves focus to its contents
    Given a passive card whose footer holds a button labeled "Renew subscription"
    When the user presses Tab
    Then focus lands on the "Renew subscription" button and never on the card itself

  # Family: assistive-tech outcome
  # S5
  Scenario: The card exposes its content without adding roles of its own
    Given a card with the heading "Monthly report" and body text
    When the accessibility tree is queried
    Then the heading and body text are exposed and the card contributes no role, name or state of its own

  # Family: form participation — a passive card has no form value.
  # The action card test is part of the CardVariants contract.

  # Family: theming
  # S6
  Scenario: A second theme restyles the card through tokens alone
    Given a page declaring the material3 theme over the default stylesheet
    When the page renders
    Then the card's surface, border and elevation resolve from material3 token values

  # S7
  Scenario: The card honors a forced dark scheme
    Given a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the card's appearance resolves from the dark token values

  # Motion is decorative by contract: end states are identical with and
  # without animation, and reduced-motion users skip the animation entirely.
  # S9
  Scenario: Reduced motion renders the card's end states without animation
    Given a user whose system prefers reduced motion
    When a card with media enters the page
    Then the card renders fully opaque in place without an entrance animation
    And its hover elevation and media emphasis apply without transitions

  # S10
  Scenario: The authored link owns navigation
    Given a card with a direct header link named "Project"
    When the reader activates the card surface
    Then the authored link opens the project destination

  # S11
  Scenario: The authored link follows the keyboard path
    Given a card with a direct header link named "Project"
    When the reader navigates with the keyboard
    Then the next Tab reaches the header link once

  # S12
  Scenario: The authored link exposes its name and state
    Given a card with a direct header link named "Project"
    When assistive technology reads the navigation
    Then link "Project" carries its authored current-page state

  # S13
  Scenario: The authored link matches the themed link treatment
    Given a card with a direct header link named "Project"
    When the link is displayed in onmars or Material 3
    Then the linked card uses the same surface and focus appearance as a generated title link

  # S14
  Scenario: The authored destination is available before registration
    Given a card with a direct header link named "Project"
    When the page loads without JavaScript
    Then the link is readable and available to follow

  # S15
  Scenario: A footer control acts independently of the authored link
    Given a card with a direct header link named "Project" and a footer button named "Bookmark"
    When the reader clicks "Bookmark"
    Then the footer action runs once and the reader stays on the current page

  # S16
  Scenario: The host reflects the selected surface variant
    Given an outlined card whose presentation is styled by the page
    When the application selects the filled surface
    Then the host's variant attribute reports "filled"

  # S17
  Scenario: Card content and focus stay visible throughout entry
    Given an outlined card with a header link and an independent footer action
    When the reader tabs through its controls during entry
    Then each control is reachable once with a visible focus indicator at the first and midpoint frames
    And text contrast is at least 4.5:1 and focus indicator contrast is at least 3:1
    And reduced motion shows the same contrast without entrance motion anywhere in the card

  # S18
  Scenario: An omitted variant leaves the host attribute absent
    Given a card with no variant selection
    When the card renders
    Then the card uses the default treatment and its variant attribute is absent
