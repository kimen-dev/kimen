Feature: TopNav
  An application header presents the brand, primary links and global actions.
  A screen app bar presents its heading, leading control and screen actions.

  # Family: core behavior
  # S1
  Scenario: A wide header presents the brand, five primary links and global actions
    Given a wide application header linking to Overview, Projects, Reports, Teams and Settings
    When the header appears
    Then the brand, five primary links and global actions are visible
    And Projects has a visible current-page indicator

  # S2
  Scenario: A narrow header discloses its primary links
    Given a header narrower than its configured collapse point
    When the user opens navigation
    Then the panel presents the primary links in their authored order
    And the brand and global actions remain visible

  # S3
  Scenario: Additional screen actions appear in an overflow menu
    Given a screen app bar with five named actions
    When the user opens More actions
    Then the first three actions remain on the bar
    And the two remaining actions are available in the menu

  # S4
  Scenario: A wide title row collapses as its scroll container scrolls
    Given a sticky large screen app bar set to collapse
    When its scroll container scrolls down
    Then the bar shrinks to the medium height
    And the screen title remains visible in the main row

  # S5
  Scenario: The app bar can tint on scroll
    Given a sticky screen app bar with the default scroll behavior
    When its scroll container scrolls down
    Then the bar takes its scrolled surface color without changing height

  # S6
  Scenario: A compact screen can have a centered title
    Given a compact screen app bar with a leading button, one action and centered title alignment
    When the app bar appears
    Then the title is centered across the full bar

  # S7
  Scenario: Search occupies the main row of a search app bar
    Given a screen app bar with a search control and a screen title
    When the app bar appears
    Then the search control is usable in the main row
    And the screen heading remains available to assistive technology

  # S20
  Scenario: A header that never collapses wraps its links onto more lines
    Given a phone-width page with a header set never to collapse and more links than fit on one line
    When the header appears
    Then every link stays in the bar, wrapping onto further lines, with no navigation button
    And the page does not scroll horizontally

  # Family: keyboard path
  # S8
  Scenario: Escape returns focus from collapsed navigation
    Given collapsed navigation is open and a primary link has focus
    When the user presses Escape
    Then the panel closes and focus returns to Open navigation

  # S10
  Scenario: An overflow action is operable from the keyboard
    Given More actions is open and its Archive action has focus
    When the user activates Archive from the keyboard
    Then the authored action runs once and focus returns to More actions

  # S11
  Scenario: The page skip link bypasses the header
    Given a page whose first focusable element is its Skip to content link
    When the user activates the skip link
    Then focus lands at the start of the main content

  # S21
  Scenario: Tab follows wrapped links in their authored order
    Given a header set never to collapse whose links wrap onto more than one line
    When the user tabs from the brand to the global actions
    Then focus visits each primary link once, in authored order

  # Family: assistive-tech outcome
  # S12
  Scenario: Navigation exposes its landmark and current page
    Given a header labeled Main where Projects is current and Notifications has three unread items
    When the accessibility tree is queried
    Then the named navigation landmark exposes Projects as the current page
    And the notification button announces its unread count

  # S14
  Scenario: The collapsed app bar exposes one heading and a named leading control
    Given a collapsible screen app bar with a Back button and a screen title set to heading level three
    When its scroll container scrolls down
    Then the title is exposed once as a level three heading
    And the leading button is named Back

  # S22
  Scenario: A header that never collapses exposes no disclosure
    Given a phone-width header set never to collapse where Projects is current
    When the accessibility tree is queried
    Then no navigation button or menu is exposed
    And the named navigation landmark exposes Projects as the current page

  # Family: form participation — N/A, TopNav contains navigation and actions and owns no field value

  # Family: theming
  # S15
  Scenario: The theme controls the app-bar surface and heading typeface
    Given a theme with a custom app-bar fill, background image, backdrop filter and heading family
    When a screen app bar appears
    Then its surface and heading use those theme values

  # S16
  Scenario: The header follows right-to-left reading order
    Given a right-to-left page with a brand, primary links and actions
    When a wide header appears
    Then the brand leads on the right and actions trail on the left

  # S17
  Scenario: Forced colors keep the current-page indicator visible
    Given a wide header with a current page and forced colors active
    When the header appears
    Then the current page is still marked by a visible bar

  # S18
  Scenario: Reduced motion makes a scroll collapse immediate
    Given a large collapsible bar with reduced motion active
    When its scroll container scrolls down
    Then the bar takes its compact layout without a transition

  # S19
  Scenario: A coarse pointer gets a touch-sized navigation trigger
    Given a narrow header on a page with a coarse pointer
    When the header appears
    Then the navigation trigger has a target of at least 44 by 44 pixels

  # Family: core behavior
  # S23
  Scenario: A phone-width header keeps its brand and actions above a full-width links row
    Given a 375 px header set never to collapse with the Gate-Driven Development brand, three primary links and a global action
    When the links cannot fit beside the brand
    Then the brand and action share the first row
    And the links occupy the full width below them

  # S24
  Scenario: Primary links stay readable as the header gets narrower
    Given a header set never to collapse with Documentación, Manifiesto and English as links
    When the header narrows
    Then each link stays fully visible and clear of the global action
    And the bar grows to hold the links without horizontal scrolling

  # S25
  Scenario: A header that never collapses keeps the existing layout when everything fits
    Given wide headers with the same brand, primary links and global action
    When one header uses a collapse point and the other never collapses
    Then the brand, links and action have matching positions and dimensions

  # Family: theming
  # S26
  Scenario: A theme can space the inline primary links apart
    Given a header showing its primary links outside the menu
    When the theme sets --ki-top-nav-links-gap
    Then the visible space between adjacent links follows that token

  # S27
  Scenario: A theme can align the primary links to the trailing edge
    Given a header showing its primary links outside the menu
    When the theme sets --ki-top-nav-links-justify to flex-end
    Then the inline links end next to the actions
    And links on their own row align to that row's trailing edge

  # S28
  Scenario: An app bar themes its subtitle background as it scrolls
    Given an app bar with custom rest and scrolled subtitle backgrounds
    When the user scrolls its content
    Then the subtitle switches to its scrolled background

  # Family: core behavior
  # S29
  Scenario Outline: A tall app bar keeps a heading with a subtitle below the controls
    Given a screen app bar of size <size> with a heading, a subtitle and named controls
    When the app bar appears expanded
    Then the heading starts at least one layout spacing XL below the controls row

    Examples:
      | size |
      | lg   |
      | xl   |

  # Family: assistive-tech outcome
  # S30
  Scenario: The disclosure exposes primary links under the named navigation landmark
    Given a collapsed header labeled Principal with a localized navigation button and Uno marked current
    When the button opens navigation
    Then the expanded button controls the panel without announcing a popup menu
    And the Principal landmark exposes Uno and Dos as links with Uno marked as the current page

  # Family: core behavior
  # S31
  Scenario: Collapsing the header preserves attributes on authored links
    Given a wide header with both implicit and explicit link roles and tab stops
    When the header becomes narrow enough to collapse
    Then the authored role and tabindex attributes are untouched

  # Family: keyboard path
  # S32
  Scenario: Tab follows the primary links in collapsed navigation
    Given an open disclosure with its Open navigation button focused
    When the user tabs through the navigation
    Then focus visits every primary link in authored order before the global actions
    And the panel closes when focus leaves navigation

  # Family: theming
  # S33
  Scenario Outline: An onmars bar uses the extra-large button height
    Given a default <variant> and an extra-large button in the onmars theme
    When the bar appears on one row
    Then the bar and button have the same height

    Examples:
      | variant |
      | header  |
      | app bar |

  # Family: theming
  # S34
  Scenario Outline: A tall onmars app bar fits the displayed title rows
    Given a <size> onmars app bar with a heading and <subtitle>
    When the bar expands
    Then it fits the title rows and their spacing below an extra-large button height control row

    Examples:
      | size | subtitle   |
      | lg   | no subtitle |
      | lg   | a subtitle  |
      | xl   | no subtitle |
      | xl   | a subtitle  |

  # Family: theming
  # S35
  Scenario: An onmars app bar collapses to the extra-large button height
    Given a tall onmars app bar with a title and subtitle and scroll collapse enabled
    When the person scrolls past the expanded title rows
    Then the bar animates to the height of an extra-large button

  # Family: theming
  # S36
  Scenario Outline: A coarse-pointer onmars bar leaves room around its controls
    Given a <variant> in the onmars theme with 44 pixel controls on a coarse pointer
    When the bar appears on one row
    Then it has the same height as an extra-large button
    And each control has at least 6 pixels of block-edge clearance

    Examples:
      | variant |
      | header  |
      | app bar |

  # Family: theming
  # S37
  Scenario Outline: A small onmars bar uses the large button height and a medium trigger
    Given a small <variant> with a menu trigger, a large button and a medium icon button in the onmars theme
    When the bar appears on one row
    Then the bar and the large button have the same height
    And the menu trigger and the medium icon button have the same size and corner radius

    Examples:
      | variant |
      | header  |
      | app bar |

  # Family: theming
  # S38
  Scenario: The extra-large onmars app bar title takes the next heading step
    Given large and extra-large onmars app bars with a heading
    When the bars expand
    Then the large heading keeps the second heading step
    And the extra-large heading uses the display typeface at the third heading step
    And the extra-large bar fits that heading below its control row

  # Family: theming
  # S39
  Scenario Outline: A coarse pointer gets touch-sized navigation targets
    Given a bar with <targets> in the default density
    When the targets are visible
    Then each target is at least 44 pixels high for a coarse pointer
    And the targets keep their density-based height for a fine pointer

    Examples:
      | targets                    |
      | wrapped primary links      |
      | disclosure primary links   |
      | app-bar overflow actions   |

  # S40
  Scenario: A wrapped links row leaves space below the links
    Given a phone-width header set never to collapse where the links cannot fit beside the brand
    When the links move onto their own row
    Then the row ends 8 pixels above the bottom of the bar by default
    And the theme can override that clearance for wrapped rows

  # Family: core behavior
  # S41
  Scenario: The first wrapped link lines up with the brand
    Given a phone-width header set never to collapse with default bar padding
    When the links move onto their own row
    Then the first link's text and the brand start at the same inline position

  # S42
  Scenario Outline: A logo and name are centered in a single-row header
    Given a single-row <theme> header with a linked 28 pixel logo and brand name
    When the header appears
    Then the center of the linked brand is within half a pixel of the bar's block center

    Examples:
      | theme      |
      | onmars     |
      | Material 3 |

  # S43
  Scenario: A phone-width app bar shows a long heading
    Given an onmars app bar with Back and Share on a 320 pixel screen
    When the user opens Manage workspace notifications
    Then the full title fits alongside the available actions without being truncated

  # S44
  Scenario: The header surface and trigger use visible edges
    Given an onmars header with collapsed primary navigation
    When the user tabs to the navigation trigger
    Then the trigger shows an outer ring and glow on the card surface

  # S45
  Scenario Outline: An app removes the divider under the bar
    Given a <state> onmars header
    When the app sets both divider width tokens to zero
    Then no divider shows under the bar

    Examples:
      | state   |
      | resting |
      | sticky  |
