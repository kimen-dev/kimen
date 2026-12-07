Feature: Mobile navigation keeps the main destinations visible
  A phone layout offers three to five labeled destinations in a bottom bar.

  # S1
  Scenario: The default bar shows the destinations at the bottom edge
    Given a mobile layout with five destinations and Home as the current page
    When the navigation is displayed
    Then the bar spans the bottom edge of the viewport
    And all five destinations show their labels and have targets at least 48 by 48 pixels

  # S2
  Scenario: The floating bar leaves room for the end of the page
    Given a scrollable page with floating navigation after its content
    When the reader scrolls to the end of the page
    Then the bar is inset from the sides and bottom of the viewport
    And the final content can scroll clear of the bar

  # S3
  Scenario: The software keyboard temporarily hides the bar
    Given a mobile layout with a text field and visible navigation
    When entering text opens the software keyboard
    Then the navigation is hidden while the keyboard is open
    And it is available again as soon as the keyboard closes

  # S4
  Scenario: Destinations use the native keyboard path
    Given Home, Search and Inbox are available in that order
    When the reader uses Tab and Shift+Tab through the bar and presses Enter on Inbox
    Then focus follows the destination order and reverses with Shift+Tab
    And the Inbox destination opens

  # S5
  Scenario: The landmark, current page and unread count are announced
    Given navigation labeled "Main" with Home current and three new items in Inbox
    When a reader inspects the navigation with assistive technology
    Then it exposes a navigation landmark named "Main"
    And the links identify Home as the current page and announce "Inbox, 3 new"

  # S6
  Scenario: The current destination remains recognizable when the display is adapted
    Given a themed bar with Home as the current destination
    When the reader uses a theme override, forced colours or reduced motion
    Then Home remains visibly distinguished from the other destinations
    And the bar uses no animation

  # S7
  Scenario: Right-to-left order and touch targets are preserved
    Given five destinations in a right-to-left phone layout
    When a reader uses a coarse pointer
    Then the first destination is at the inline start
    And every link remains at least 48 by 48 pixels

  # S8
  Scenario: The onmars bar shares the sidebar's current destination treatment
    Given the onmars theme and Home current in both mobile navigation and the sidebar
    When the fixed or floating bar is displayed
    Then the whole Home link has the same background and ink as the current sidebar row
    And the unfilled and unoutlined icon sits above an 11 CSS pixel label
    And the floating bar uses the card corner radius and level-three elevation

  # S9
  Scenario: An onmars destination gives pointer feedback
    Given the onmars theme and an available destination other than the current page
    When the reader hovers over or presses that destination
    Then the whole destination uses the sidebar's hover background and ink
    And colour, shadow and scale use a fast transition unless reduced motion is preferred

  # S10
  Scenario: Material 3 retains the current icon pill and floating bar shape
    Given the Material 3 theme with Home as the current destination
    When the floating bar is displayed
    Then Home has an outlined pill behind its icon
    And the floating bar has rounded ends
    And hovering another destination leaves its appearance unchanged

  # S11
  Scenario: The onmars bar is as tall as an extra-large button
    Given the onmars theme in a light or dark scheme beside an extra-large button
    When the fixed or floating bar is displayed
    Then the bar is as tall as the button, not counting its border and the bottom safe area
    And every destination target is at least 48 by 48 pixels and 4 pixels from the top and bottom of the bar
    And the Material 3 bar remains 64 pixels tall

  # S12
  Scenario: Use a native destination before and after registration
    Given a mobile navigation bar row with a native destination in its default content
    When the page becomes interactive
    Then the same link remains available with its authored destination
    And the row creates no second navigation control

  # S13
  Scenario: Reach the native destination by keyboard
    Given a mobile navigation bar row with a native destination
    When the user tabs through the navigation
    Then the native link is the row's only tab stop
    And focus moves to the next control on the following Tab

  # S14
  Scenario: Expose the native destination to assistive technology
    Given a mobile navigation bar row with a named native destination
    When the user explores the row with assistive technology
    Then the destination is announced as a link with its authored name
    And the link exposes its own current-page marker

  # S15
  Scenario: Style the native and attribute destinations consistently
    Given a mobile navigation bar with native and attribute destinations
    When the theme styles the rows
    Then both modes use the same token-backed resting and interaction styles

  # S16
  Scenario: Floating destinations respond to density
    Given an onmars floating navigation bar
    When the user sets compact density
    Then the destinations shrink by eight pixels and keep their targets separate
