Feature: Sidebar navigation for grouped application sections
  The sidebar presents routes and account access in a full navigation panel or icon rail.

  # S1
  Scenario: The expanded sidebar shows navigation and account content
    Given a sidebar with a brand, an Inbox count of 12 and an account trigger
    When the sidebar is displayed
    Then the brand, Inbox label and count are visible
    And the account trigger is at the foot

  # S2
  Scenario: A new sidebar restores the saved mode for its profile
    Given one profile has chosen the rail and another has no saved preference
    When the two profiles reopen their navigation
    Then the first profile sees the rail
    And the second profile sees the expanded sidebar

  # S3
  Scenario: The sidebar exposes one named navigation landmark with a labelled list
    Given navigation named "Main" with a Workspace group and a current Members link
    When assistive technology reads the navigation
    Then a single Main landmark contains a list named "Workspace"
    And the Members link is announced as the current page

  # S4
  Scenario: Space collapses the sidebar without losing focus
    Given the expanded sidebar's collapse button has focus
    When the user presses Space
    Then the focused button is named "Expand sidebar" and reports that it is collapsed
    And the sidebar reports the new collapsed state

  # S5
  Scenario: Focusing a rail item reveals its full label and count
    Given the rail's Inbox link has 12 new items
    When the user tabs to Inbox
    Then the link is named "Inbox, 12 new"
    And a tooltip shows the same text beside the dot-marked link

  # S6
  Scenario: Hovering a rail item reveals its full name
    Given the icon rail contains a Members link
    When the user hovers over Members
    Then a tooltip shows "Members"

  # S7
  Scenario: A theme can repaint the current item
    Given a sidebar with a current Home link
    When the theme overrides the current background and foreground tokens
    Then the Home link repaints both colors

  # S8
  Scenario: The rail centers items and mirrors the count marker
    Given an icon rail with 12 new items in Inbox
    When the page switches to right-to-left layout
    Then the Inbox icon remains centered
    And the dot sits at the link's inline end

  # S9
  Scenario: Coarse pointers get larger sidebar targets
    Given a sidebar in a touch-density region on a coarse-pointer device
    When the user opens its icon rail
    Then the collapse control and links each retain a 44 pixel target at the default text size

  # S10
  Scenario: Changing an item count updates the meaning of the link
    Given a rail link named "Inbox, 12 new"
    When the application clears its unread count
    Then the link is named "Inbox"
    And the dot is absent

  # S11
  Scenario: Forced colors retain the current item and unread indicators
    Given an icon rail with a current Inbox link and 12 unread items
    When the operating system applies forced colors
    Then the current row and its unread dot remain distinguishable

  # S12
  Scenario: The rail appears without motion
    Given a visitor who prefers reduced motion
    When the visitor collapses the sidebar
    Then the navigation changes to rail width without an animation

  # S13
  Scenario: Changing sidebar mode keeps each row at its configured height
    Given an expanded sidebar with long destination names
    When the visitor collapses the sidebar
    Then every destination stays within its configured row height throughout the change

  # S14
  Scenario Outline: An unsized SVG fills the sidebar icon box
    Given a sidebar item with a decorative SVG and a custom icon size
    When the sidebar is displayed in <mode> mode
    Then the SVG uses the configured size on both axes

    Examples:
      | mode     |
      | expanded |
      | rail     |

  # S15
  Scenario: Group headings leave room for the current destination
    Given the sidebar has a group following another destination
    When the sidebar is shown expanded
    Then the title is closer to its first destination than to the preceding destination
    And the title is separated from the current row's background
    And the title uses the configured group insets

  # S16
  Scenario Outline: Onmars sidebar rows follow the medium button scale
    Given an onmars sidebar and a medium button
    When the sidebar is shown in <mode> mode
    Then the destination row and the button have the same height and corner radius

    Examples:
      | mode     |
      | expanded |
      | rail     |

  # S17
  Scenario: Use a native destination before and after registration
    Given a sidebar row with a native destination in its default content
    When the page becomes interactive
    Then the same link remains available with its authored destination
    And the row creates no second navigation control

  # S18
  Scenario: Reach the native destination by keyboard
    Given a sidebar row with a native destination
    When the user tabs through the navigation
    Then the native link is the row's only tab stop
    And focus moves to the next control on the following Tab

  # S19
  Scenario: Expose the native destination to assistive technology
    Given a sidebar row with a named native destination
    When the user explores the row with assistive technology
    Then the destination is announced as a link with its authored name
    And the link exposes its own current-page marker

  # S20
  Scenario: Style the native and attribute destinations consistently
    Given a sidebar with native and attribute destinations
    When the theme styles the rows
    Then both modes use the same token-backed resting and interaction styles

  # S21
  Scenario: The in-flow surface follows the card
    Given an onmars sidebar showing Workspace navigation
    When the component appears
    Then its frame draws the flat card surface and hairline
