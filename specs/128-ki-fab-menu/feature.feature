Feature: Floating action menu
  A floating action button reveals a short stack of related actions above it.

  # S1
  Scenario: The floating button opens and closes the stack
    Given the closed "Create" menu contains "New message" and "New event"
    When the user clicks Create
    Then the actions appear above a "Close menu" button
    And the page receives one open notification

  # S2
  Scenario: Choosing an action closes the stack
    Given the "Create" menu is open with a "New message" action valued "message"
    When the user selects New message
    Then the page receives the selection "message" and one close notification
    And focus returns to Create

  # S3
  Scenario: The scrim dismisses the menu
    Given the "Create" menu is open with its scrim enabled
    When the user clicks the scrim
    Then the actions and the scrim disappear and focus returns to Create

  # S4
  Scenario: The stack shows at most six actions
    Given the "Create" menu has seven actions in document order
    When the menu opens
    Then only the first six actions are available

  # S5
  Scenario: The trigger is unavailable with fewer than two actions
    Given the "Create" menu has only one action
    When the menu appears
    Then the Create button is disabled and no actions are shown

  # S6
  Scenario Outline: Opening from the trigger places focus at a menu edge
    Given the closed "Create" menu button is focused
    When the user presses <key>
    Then the menu opens and focus moves to <action>

    Examples:
      | key       | action      |
      | Enter     | New message |
      | Space     | New message |
      | ArrowDown | New message |
      | ArrowUp   | New event   |

  # S7
  Scenario Outline: Vertical navigation moves among the actions
    Given the menu is open with focus on <start>
    When the user presses <key>
    Then focus moves to <destination>

    Examples:
      | start       | key       | destination |
      | New message | ArrowDown | New event   |
      | New event   | ArrowDown | New message |
      | New message | ArrowUp   | New event   |
      | New event   | Home      | New message |
      | New message | End       | New event   |

  # S8
  Scenario: Escape restores focus to the menu button
    Given the "Create" menu is open with focus on New message
    When the user presses Escape
    Then the menu closes and focus returns to Create

  # S9
  Scenario Outline: Tab leaves the menu in the page's focus order
    Given the "Create" menu is open between the First and Last page controls
    When the user presses <key> from an action
    Then the menu closes and focus moves to <destination>

    Examples:
      | key       | destination |
      | Tab       | Last        |
      | Shift+Tab | First       |

  # S10
  Scenario: A link action navigates to its destination
    Given the open menu has focus on "New event" linked to "#new-event"
    When the user presses Enter
    Then the browser navigates to "#new-event" and the menu closes

  # S11
  Scenario: Assistive technology can identify the menu and its actions
    Given a closed menu named "Create" with button and link actions
    When the user opens the menu
    Then the trigger exposes an expanded menu popup and controls the "Create" menu
    And the menu owns the "New message" and "New event" menu items

  # S12
  Scenario: The open trigger uses the primary color pair
    Given a "Create" menu with a surface trigger and a theme with a custom primary FAB color pair
    When the menu opens
    Then the close button uses the primary pair and items use the menu's item color pair

  # S13
  Scenario: The stack follows the logical edge in right-to-left layouts
    Given a right-to-left page with a fixed "Create" menu
    When the menu opens
    Then the trigger sits at the bottom left and the actions stack above its left edge

  # S14
  Scenario: Forced colors preserve the action boundaries and keyboard focus
    Given the system forces its color palette
    When the user opens the "Create" menu with the keyboard
    Then the trigger and first action have visible edges and the action has a visible focus indicator

  # S15
  Scenario: Reduced motion allows the stack to open immediately
    Given the user requests reduced motion
    When the user opens the "Create" menu
    Then the actions appear without animation

  # S16
  Scenario: Coarse pointers retain roomy action targets at compact density
    Given a coarse-pointer device displays the "Create" menu at compact density
    When the user opens the menu
    Then the trigger and actions each have a target at least 56 pixels wide and high

  # S17
  Scenario: Removing a boolean override restores its default on state
    Given a floating action menu with scrim set to "false"
    When the application removes the attribute
    Then the corresponding property reads true

  # Family: core behavior
  # S18
  Scenario: The menu trigger has hover and pressed feedback
    Given an enabled menu trigger
    When the user interacts with it using a pointer
    Then hover raises the trigger and shows a state layer
    And pressing shows a stronger layer and scales the trigger only when motion is allowed

  # S19
  Scenario: The menu action has hover and pressed feedback
    Given a visible command or link action in the open menu
    When the user interacts with it using a pointer
    Then hover shows a state layer at the theme’s hover elevation
    And pressing shows a stronger layer and scales the action only when motion is allowed

  # Family: theming
  # S20
  Scenario: Each theme uses its own menu geometry
    Given a floating action menu in onmars or Material 3
    When the menu opens
    Then the trigger is 48 pixels tall and the actions are 40 pixels tall in onmars
    And the trigger and actions are 56 pixels tall in Material 3

  # S21
  Scenario: Trigger variant tokens customize the hover and pressed paint
    Given a menu with custom trigger state fills and layers
    When the user interacts with the trigger
    Then the visible state uses the fill and layer for the trigger's current variant

  # S22
  Scenario: Action variant tokens customize the hover and pressed paint
    Given a menu action with custom state fills and layers
    When the user interacts with the action
    Then the visible state uses the fill and layer for the action's variant

  # S23
  Scenario: Onmars default actions use the neutral secondary button palette
    Given an open onmars menu with a default action and level 2 elevation
    When the pointer hovers over the action
    Then the action uses the neutral secondary hover fill and keeps its elevation

  # Family: keyboard path
  # S24
  Scenario Outline: Holding Space gives the menu button pressed feedback
    Given focus on the <control>
    When the user holds Space
    Then the control shows the pressed layer before activation

    Examples:
      | control          |
      | menu trigger     |
      | command action   |

  # S25
  Scenario: The authored link owns navigation
    Given a floating menu with a direct link named "New event" in an item
    When the reader activates the linked menu item
    Then the authored link opens the event destination

  # S26
  Scenario: The authored link follows the keyboard path
    Given a floating menu with a direct link named "New event" in an item
    When the reader navigates with the keyboard
    Then arrow keys reach the link, Space activates it and Escape closes the menu

  # S27
  Scenario: The authored link exposes its name and state
    Given a floating menu with a direct link named "New event" in an item
    When assistive technology reads the navigation
    Then menu item "New event" keeps the authored name

  # S28
  Scenario: The authored link matches the themed link treatment
    Given a floating menu with a direct link named "New event" in an item
    When the link is displayed in onmars or Material 3
    Then the linked item uses the same floating menu appearance as a generated link

  # S29
  Scenario: The authored destination is available before registration
    Given a floating menu with a direct link named "New event" in an item
    When the page loads without JavaScript
    Then the link is readable and available to follow

  # S30
  Scenario: An initially expanded action menu preserves page focus
    Given the user is focused on the page search field
    When the Create menu renders already expanded
    Then the Create actions are visible
    And focus stays on the page search field

  # S31
  Scenario: An application can open a loaded action menu with entry focus
    Given the Create action menu is loaded and closed
    When the application opens the menu
    Then focus reaches its first action

  # S32
  Scenario: Opening focus follows the first action when it becomes available
    Given the Create action menu is ready before its actions
    When the user opens the Create menu
    Then the menu receives focus while its first action is unavailable
    And that action receives focus when it becomes available while the menu still has focus

  # S33
  Scenario: An application can take focus after the menu opens
    Given the Create menu and its actions are ready
    When the user opens the Create menu
    Then its first action receives focus before the application hears that it is open
    And focus stays where the application moves it after opening
