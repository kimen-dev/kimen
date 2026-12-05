Feature: Native links and actions with the Kimen button appearance
  Links and form actions keep their browser behavior and their button
  appearance when the page cannot run JavaScript.

  # S1
  Scenario: A call to action navigates without JavaScript
    Given a page with JavaScript disabled and a primary "Start with your agents" link
    When the reader follows the link
    Then the browser opens the destination
    And the link has the primary button appearance before navigation

  # S2
  Scenario: The call to action has one keyboard stop and activates with Enter
    Given a focused "Start with your agents" link between two other links
    When the reader presses Enter
    Then the browser opens the destination
    And the call to action occupies one stop in the page tab order

  # S3
  Scenario: Assistive technology announces the destination link by its label
    Given a button-styled link with a decorative icon and the text "Start with your agents"
    When assistive technology inspects it
    Then it exposes the role link and the name "Start with your agents"

  # S4
  Scenario: The link matches the button for the chosen hierarchy, intent and size
    Given a link and a Kimen button with the same hierarchy, intent, size and text
    When a reader views them
    Then their dimensions, corners, fill, border, ink and typography match
    And the medium size is used when a size is omitted

  # S5
  Scenario: Link feedback matches the button as the reader interacts
    Given a link and a Kimen button with the same appearance
    When the reader focuses, hovers or presses either control
    Then their corresponding focus, hover and pressed appearances match
    And pressing scales each control only when motion is permitted

  # S6
  Scenario: The link follows the active theme and appearance preferences
    Given a link and a Kimen button with the same hierarchy, intent and size
    When the page changes theme, appearance preference or button token values
    Then both update their appearance together

  # S7
  Scenario: The link follows the region's control density
    Given a link and a Kimen button with the same size in a compact or touch region
    When the reader uses a control in that region
    Then the link and button have the same painted height
    And a small link in a touch region can be reached outside its painted box

  # S8
  Scenario: The link follows the button's motion settings
    Given a link and a Kimen button with the same appearance
    When the reader changes their motion preference
    Then both use the same transitions when motion is permitted
    And both update immediately when reduced motion is requested

  # S9
  Scenario: A link with no recognized variant uses the secondary appearance
    Given a button-styled link with an empty or unrecognized variant
    When a reader views the link
    Then the link has the secondary button appearance

  # S10
  Scenario: A native button keeps its action and Kimen appearance
    Given a styled native button labeled "Reset preferences" in a form with edited values
    When the user activates the focused button with Space
    Then the form returns to its initial values
    And assistive technology exposes a button named "Reset preferences"

  # S11
  Scenario: Clicking a native submit button submits the edited values without scripts
    Given a script-free form with topic "Early edit" and updates checked
    When the user clicks the styled "Save preferences" button
    Then the browser sends topic "Early edit" and updates "yes" to the form destination

  # S12
  Scenario: A disabled native button looks unavailable and cannot activate
    Given a disabled native "Save preferences" button
    When the user tries to activate the button
    Then the button keeps the unavailable palette and the form stays open
    And assistive technology exposes the button as disabled

  # S13
  Scenario: Native button paint matches Kimen in the reader's theme
    Given a native button, link and Kimen button with the same hierarchy, intent, size and text
    When the reader views or interacts with the controls in their theme
    Then their available palettes, dimensions, corners and typography match
    And focus, hover and press feedback respect the reader's appearance and motion preferences
