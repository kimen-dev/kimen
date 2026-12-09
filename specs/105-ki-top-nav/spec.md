# TopNav (issue 357)

The application header groups a brand, up to five primary sections and
global actions. Use a sidebar for deeper navigation and tabs for in-page
views. Use the app-bar variant for a single screen's heading and controls.
Link and action destinations belong to the consuming app.

## Interpretations

- Agent's choice, pending founder confirmation. Measure available inline
  size on the component. Use the same threshold for compact title centering.
  Header sizes `lg` and `xl` fall back to `md`.
- Agent's choice, pending founder confirmation. Use the nearest vertical
  scrolling ancestor or the document for scroll behavior. Both scrolling
  modes tint the surface. Tall bars collapse after scrolling past the extra
  title-row height. Their reserved layout space keeps the scroll range stable.
- Original interpretation, superseded for the header by W13.
  Agent's choice, pending founder confirmation. Expose localized menu labels
  as props. Use TopNav-owned anchored menus with Menu keyboard behavior
  because the shared Menu element is absent from the assigned branch.
  Position them with scoped CSS anchors and viewport flip fallbacks.
- Agent's choice, pending founder confirmation. Three direct actions stay
  visible and subsequent named buttons or links appear in overflow. The
  search slot replaces the visible heading in a one-row bar while keeping
  its heading available to assistive technology.
- Agent's choice, pending founder confirmation. Keep the document's skip
  link and the account trigger with the page author. Put the notification
  count in the button name as well as in its decorative Counter slot.

- Agent's choice, pending founder confirmation. Keep the HTML `title`
  attribute and use `screenTitle` for the framework property because Stencil
  reserves the native property name.
- Agent's choice, pending founder confirmation. Use supporting ink for
  ordinary links and subtitles. Its standard value is medium emphasis and
  the contrast-more mode strengthens it. Draw the current indicator as a
  logical border so forced colors can preserve the mark.
- Founder decision (2026-11-27, 0.6.0 feedback F2). With `collapse-at="none"`,
  the brand, links and actions share a row when they fit. If they run out of
  room, the brand and actions keep the first row, the links wrap across the
  full width below, and the bar grows to hold them. The DOM and Tab order
  both stay brand, links, actions. In the stacked layout, Tab reaches the
  visually earlier actions after the links.
- Flexbox detects the fit from the intrinsic widths of the three groups,
  including the themed column gap. The existing ResizeObserver reads the
  resulting flex lines and queues the visual reorder. The action width caps
  the brand so they can share the first row on very narrow bars. With a CSS
  length, the header stays a fixed-height row above the collapse point. An
  app bar with `none` has no compact title alignment.

- Agent's choice, pending founder confirmation. Record the measured MCP
  Apps and MCP server byte increases in the component budget metadata.
  The baseline is the starting commit `183f880`. Both builds used Node
  26.5.0 and matching dependency layouts. The values below are exact
  positive deltas for the whole artifacts.

  | Artifact | Raw bytes | Gzip bytes | Brotli bytes |
  | --- | ---: | ---: | ---: |
  | MCP Apps self-contained document | 23162 | 5790 | 4711 |
  | MCP server binary | 36465 | 8167 | 5630 |

## Amendment (2026-11-29, integrator feedback W4)

Expanded large and extra-large app bars with a subtitle leave at least
`ki.layout.spacing.xl` between the controls row and the heading. The bar
grows when the heading and subtitle need more room. Scroll collapse still
animates to the one-row bar and reserves the expanded height in the layout.

## Founder amendment (2026-11-29, W13)

A collapsed header uses disclosure navigation. The localized button controls
a panel inside the named navigation landmark and exposes its expanded state.
The primary links retain their authored attributes and current-page state.
Opening keeps focus on the button. Tab follows the authored link order,
leaving the navigation landmark closes the panel, and Escape closes it and
returns focus to the button. The app-bar action overflow continues to use the
menu pattern.

S2 and S8 retain their intent with disclosure wording. S32 and S30 replace
the menu-specific S9 and S13, and S31 covers authored attributes.

<details>
<summary>Previous wording for S2, S8, S9 and S13</summary>

```text
  # S2
  Scenario: A narrow header moves the primary links into a menu
    Given a header narrower than its configured collapse point
    When the user opens navigation
    Then the menu presents the primary links in their authored order
    And the brand and global actions remain visible

  # S8
  Scenario: Escape returns focus from collapsed navigation
    Given the user opened collapsed navigation with the keyboard
    When the user presses Escape
    Then the menu closes and focus returns to Open navigation

  # S9
  Scenario: Arrow and boundary keys move among collapsed links
    Given collapsed navigation is open and Overview has focus
    When the user moves through the menu with the keyboard
    Then the arrows wrap and Home and End reach its boundaries
    And a letter key reaches a link with a matching name

  # S13
  Scenario: The collapsed menu is named by its trigger
    Given a collapsed header with a localized navigation trigger
    When the trigger opens the menu
    Then the trigger exposes its expanded state and controls the named menu
    And the current page is still identified
```

</details>

## Scenario Family Coverage

| Family                 | Scenario IDs                            | N/A justification                                                        |
| ---------------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| Core behavior          | S1, S2, S3, S4, S5, S6, S7, S20, S23–S25, S29, S31, S41, S42 |                                                                    |
| Keyboard path          | S8, S10, S11, S21, S32                  |                                                                          |
| Assistive-tech outcome | S12, S14, S22, S30                      |                                                                          |
| Form participation     | N/A                                     | TopNav owns no value. Slotted controls participate on their own terms.    |
| Theming                | S15, S16, S17, S18, S19, S26, S27, S28, S33, S34, S35, S36, S37, S38, S39, S40, S45 |                                                                          |

## Gherkin contract

```gherkin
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
```

## Founder amendment (2026-11-29, X9)

The onmars default header and app bar use the extra-large button height. Tall app bars fit their heading and optional subtitle below that control row, including the title spacing established in W4. Scroll collapse animates back to the control row height. Material 3 keeps its original bar dimensions.

## Founder decision (2026-11-29, X9 follow-up)

The onmars small header and small app bar use the large button height (48 px). Their menu trigger matches the medium icon button in size and corner. On a coarse pointer the trigger keeps its 44 px target, which leaves 2 px to each bar edge inside 48 px. The onmars extra-large app bar sets its heading in the display typeface at the heading step after the large title, and the bar fits that heading with the same row arithmetic as W4 and X9. The large app bar is unchanged. Material 3 keeps all of its bar sizes and title type.

## Founder amendment (2026-11-30, Y2)

On a coarse pointer, primary links in the header, links in its disclosure and
app-bar overflow items use the greater of the shared touch target and the
current density minimum. This refines spec 045 A1-D6 at the component level,
as the TopNav trigger, menu items and tree items already do. Touch density
remains opt-in, and fine pointers keep their density-based targets.

When links move onto their own row, `--ki-top-nav-wrap-padding-block-end`
defaults to the 8 px medium layout spacing in onmars and Material 3. The
wrapped row offsets the links' inline inset by up to the bar padding, so
leading link text aligns with the brand at the default padding and trailing
link text aligns with the content edge when the theme selects `flex-end`.
The linked logo and name sit at the block center of a single-row header.

## Design derivation

The in-flow onmars bar takes Card fill, edge and corner. The trigger uses Button press and focus feedback. A single-row app bar can grow when its title wraps.
