Feature: Stepper shows progress through named steps
  People can check their place in an ordered task and return to completed steps.

  # S1
  Scenario: A vertical stepper describes the state of each step
    Given a vertical setup stepper with completed, current, upcoming and error steps
    When the person reads the stepper
    Then the four steps appear vertically in order with distinct markers
    And the Review step shows its description

  # S2
  Scenario: A horizontal stepper summarizes progress in a narrow space
    Given a horizontal stepper whose third of four steps is current
    When its available inline size narrows below 22rem
    Then the visible summary says "Step 3 of 4"
    And the full list is available through the summary disclosure

  # S3
  Scenario: Step changes update the displayed position
    Given a narrow stepper whose second of three steps is current
    When the author inserts a step before the current step
    Then the summary says "Step 3 of 4"

  # S4
  Scenario: Completed steps provide native keyboard navigation
    Given a completed Account step with a destination and a current Invite step with a destination
    When the person navigates using Tab and Enter
    Then Account is a focusable link that opens its destination
    And Invite stays out of the tab sequence

  # S5
  Scenario: A narrow stepper reveals its links from the keyboard
    Given a collapsed stepper with a completed Account link
    When the person activates its summary with Space
    Then the ordered list is expanded
    And the Account link can be reached with Tab

  # S6
  Scenario: Assistive technology can read the ordered states
    Given the named Setup progress stepper showing Account, Invite, Review and Publish
    When assistive technology reads the expanded steps
    Then it finds a list named "Setup progress" with the four list items in order
    And it reads a text equivalent for each state
    And only Invite is indicated as the current step

  # S7
  Scenario: Semantic theme overrides repaint the completed marker
    Given a stepper with a completed Account step
    When the theme changes the primary medium-emphasis surface
    Then the completed marker takes the new fill

  # S8
  Scenario: Horizontal steps follow the writing direction
    Given a wide horizontal stepper with Account before Invite
    When the page uses a right-to-left writing direction
    Then Account appears to the right of Invite in the same row

  # S9
  Scenario: Back links honor touch density
    Given a stepper with a completed Account link in a touch-density region
    When a person views it with a coarse pointer
    Then the link has at least a 44 by 44 CSS pixel target

  # S10
  Scenario: State differences survive forced colors
    Given a stepper with completed, current, upcoming and error steps
    When forced colors are active
    Then the completed and error glyphs remain visible
    And the current and upcoming markers retain visible and distinct outlines

  # S11
  Scenario: Progress updates stay static under reduced motion
    Given a stepper in a reduced-motion environment
    When the author changes the current step
    Then the current marker moves to the new step without animation

  # S12
  Scenario: A compact stepper can localize its summary
    Given a narrow stepper with localized summary text and no current step
    When its count is presented
    Then the summary uses the localized step count without inventing a current position

  # S13
  Scenario: The authored link owns navigation
    Given a stepper with a direct link named "Account" in a step
    When the reader follows the step link
    Then one native link opens the account destination

  # S14
  Scenario: The authored link follows the keyboard path
    Given a stepper with a direct link named "Account" in a step
    When the reader navigates with the keyboard
    Then the step link is reached once and compact disclosure still works

  # S15
  Scenario: The authored link exposes its name and state
    Given a stepper with a direct link named "Account" in a step
    When assistive technology reads the navigation
    Then link "Account" keeps its name and the current step is exposed

  # S16
  Scenario: The authored link matches the themed link treatment
    Given a stepper with a direct link named "Account" in a step
    When the link is displayed in onmars or Material 3
    Then the step link has the same appearance as a generated step link

  # S17
  Scenario: The authored destination is available before registration
    Given a stepper with a direct link named "Account" in a step
    When the page loads without JavaScript
    Then the link is readable and available to follow

  # S18
  Scenario: The collapsed disclosure has visible focus
    Given an onmars stepper in a phone-width column
    When the user tabs to its disclosure
    Then the extra-small control shows a ring and glow
