# Feature specification for ki-mobile-nav

**Branch** `feat/407-ki-mobile-nav` · **Issue** [#407](https://github.com/kimen-dev/kimen/issues/407)

Use a bottom navigation landmark for three to five top-level destinations in a phone app or narrow layout. Use buttons for actions and share the application's breakpoint with TopNav or Sidebar on wider layouts.

## Gherkin scenarios

**2026-11-30** — A direct `a[href]` in the default slot supplies the native destination. Anchor-child navigation has no form participation.

```gherkin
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
```

## Scenario families

| Family | Scenarios | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S12 | |
| Keyboard path | S4, S13 | |
| Assistive-tech outcome | S5, S14 | |
| Form participation | | Navigation links have no form value, validity or submission behavior. |
| Theming | S6, S7, S8, S9, S10, S11, S15 | |

## Requirements

- Paint a fixed full-width bar with a top border by default, or an inset elevated pill in the floating variant. Respect the bottom safe-area inset.
- Give each destination a decorative icon, a visible label and a native link with a target at least 48 by 48 CSS pixels. The app supplies the current destination. The current icon has a pill and its link exposes `aria-current="page"`.
- Show positive unread counts using `ki-counter`. Include the full count in the anchor's accessible name and localize its suffix.
- Reserve enough space after page content for the bar and its bottom inset. Remove that reserve while the software keyboard hides the navigation.
- Provide semantic token aliases for component styling and register both tags in the catalog and framework wrappers.

## Interpretations

- **Agent's choice, pending founder confirmation.** The app controls the responsive breakpoint, whom it marks current and the number of direct destinations. A nav placed after content provides its own in-flow space for scroll clearance. Use a single instance per layout.
- **Agent's choice, pending founder confirmation.** MobileNav detects a reported software keyboard rectangle or a keyboard-sized loss in available height while an editable control has focus. Pinch zoom alone keeps the bar visible.
- **Agent's choice, pending founder confirmation.** Counter caps the painted value at `99+`. A localizable `count-label` template uses `{count}` for the full rounded count and defaults to `{count} new`.
- **Agent's choice, pending founder confirmation.** The landmark label defaults to `Main`. Navigation uses native anchors and the catalog's standard click binding when an action is declared.
- **Agent's choice, pending founder confirmation.** Use the supporting ink role for inactive labels. It matches medium-emphasis ink in standard mode and adapts in contrast-more.
- **Agent's choice, pending founder confirmation.** Use the public API gate's major classification for the generated loader `Components` and `JSX` namespace changes. The two tags themselves are additive.
- **Agent's choice, pending founder confirmation.** Use the indicator ink for an inset hairline around the current pill so its shape remains distinct from either bar surface.

## 2026-11-29 founder amendment (W12)

The visual requirements and interpretations above record the original design. This amendment assigns the outlined icon pill and the round floating bar to Material 3 and specifies the onmars treatment.

- Onmars paints the whole current link with the sidebar item's current background, ink and radius. Links have an inset of `ki.space.xs` on the block axis and `ki.space.xxs` on the inline axis. The icon has no separate fill or outline in the standard display.
- Hover and press share the sidebar item's hover colours on other destinations. The fast colour transition is disabled when the reader prefers reduced motion.
- The onmars floating bar uses the card radius and level-three elevation. The icon stays above the caption-1 medium label, unread counts remain visible, and links still have at least 48 × 48 CSS pixels of target area.
- S6 now names Home rather than the current icon, because onmars marks the whole link. It previously read "Then the current icon remains visibly distinguished from the other icons". Its theme override, forced-colours and reduced-motion conditions are unchanged.

## 2026-11-29 founder amendment (bar height)

The onmars control scale has 24, 32, 40, 48 and 56 px steps, so the 64 px bar is outside it. This amendment sets the onmars bar to the 56 px extra-large step and leaves Material 3 unchanged.

- Onmars `--ki-mobile-nav-height` aliases `ki.space.16xl`, 56 CSS px at the default root size. This is the height of `ki-button size="xl"`. Material 3 keeps `ki.navigation-bar.bar-height`, 64 CSS px, in its own override.
- **Agent's choice, pending founder confirmation.** A 56 px bar leaves 48 px for the link once the 4 px block insets are taken out. The 28 px current icon box made the onmars link 50 px tall and grew the bar to 58 px. Onmars `--ki-mobile-nav-indicator-block-size` therefore aliases `ki.space.7xl`, 24 px, the first step of the onmars scale. The icon, the caption-1 label and the gap between them keep their sizes, and the box is only painted in forced colours. Material 3 keeps its 28 px pill.
- **Agent's choice, pending founder confirmation.** The bar keeps ignoring density, as before. Compact and touch keep the 56 px bar, while an extra-large button is 48 px in compact and 60 px in touch.
- S11 adds the bar height to the theming family.

## Derived from

The onmars floating bar takes the Card corner and Menu elevation. Its 56 px
height includes the edge. Destinations take the large Button corner and label
size and the Sidebar item's current colours. Compact and touch adjust the
minimum destination size. The bar grows if its destinations need more room.
