# Feature Specification: Search

**2026-11-27 founder decision (F4).** The gate-driven.dev integrator report led to one boolean attribute rule. An absent attribute uses the property default. A present attribute is true unless its value is exactly `"false"`.

**2026-11-29 founder decision (Lot X2).** The onmars search bar uses the
medium input’s size, surface, typography and outlined edge. Its actions use
the small icon-button size with the density target floor. The docked view uses
the menu’s surface, outline, elevation and row corners, with a 4px inset and a
4px gap. The fullscreen dialog keeps its existing appearance. Material 3
keeps its pre-amendment values.

**2026-11-29 verification (Lot X2).** The focused onmars bar shows the medium
input’s focus ring outside its edge, with the same offset and halo (S26);
Material 3 keeps the ring inside the edge. The 44px clear target of S25 comes
from touch density: a coarse pointer alone keeps the density floor of the
small icon button, as spec 094 S12 requires.

**2026-11-29 amendment (Lot X2b).** In both color schemes, onmars search
actions take the small icon-button corners. The bar follows the medium input
for hover fill and edge, focus fill, query typography, height and padding
across densities. The docked view follows menu-item sizing, spacing and
typography across densities (S27–S32). Material 3 retains its existing values.
It leaves nine of the new tokens unset (the bar's hover and focus fills, the
action corner, the query weight and line height, and the row height, touch
height, text size and line height), so its search keeps its earlier defaults.

**2026-11-29 founder decision (fullscreen actions).** In onmars, the Back and
Clear actions of the fullscreen view take the large icon button’s 48px size,
12px corner and 24px glyph, in both color schemes, and keep a target of at
least 44px (S33). S27 now covers the actions of the docked bar only. The same
view control size sets the minimum height of the fullscreen rows, which moves
from 44px to 48px. Material 3 keeps its values.

**Issue** #378 · **Branch** `feat/378-ki-search`

Search composes a pill-shaped query field with a view for suggestions, recent
queries and host-rendered results. The design-system Search reference defines
the visual anatomy. The issue defines the responsive and accessibility contract.

## Interpretations

- **Agent's choice, pending founder confirmation.** Typed input is debounced by
  200 ms. Enter and suggestion selection report a search immediately and keep
  the view open for results. Form submission remains a separate form action.
  Clear cancels pending input and reports `ki-clear`.
- **Agent's choice, pending founder confirmation.** The host supplies search
  history as declarative children. Removing a recent query hides it while that
  query is assigned to its child and emits `ki-remove-recent` for host persistence.
  The recent group uses native search and remove buttons in the Tab sequence.
  Arrow keys act on the suggestion listbox.
- **Agent's choice, pending founder confirmation.** Voice search is a labelled
  button supplied by the host in the trailing slot. Search uses the shared
  anchored overlay and native modal dialog on this branch. The TopNav
  search app bar is tracked in its own addendum.
- **Agent's choice, pending founder confirmation.** Text labels and the
  suggestion-count and removal-label templates are overridable for localization.
  Search highlights literal, case-insensitive matches in suggestion titles.
- **Agent's choice, pending founder confirmation.** Placeholder and supporting
  text use the semantic supporting-text ink. It preserves the standard
  theme appearance and strengthens contrast when the user requests it.

## Scenario Family Coverage

| Family | Scenario IDs | N/A rationale |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S22 | |
| Keyboard path | S6, S7, S8, S9, S10, S11 | |
| Assistive-tech outcome | S12, S13, S14 | |
| Form participation | S15, S16, S34 | |
| Theming | S17, S18, S19, S20, S21, S23, S24, S25, S26, S27, S28, S29, S30, S31, S32, S33 | |

## Gherkin

```gherkin
Feature: Search
  Search collects a query and surfaces suggestions, recent searches, and results
  in a docked or full-screen view.

  # S1
  Scenario: Editing a query opens search and delivers the latest text
    Given the search bar is empty
    When the user types "dialog" without pausing
    Then the search view is open
    And one ki-input event reports "dialog" after the debounce

  # S2
  Scenario: A suggestion runs its query
    Given search suggests "Dialog" with the query "ki-dialog"
    When the user chooses "Dialog"
    Then one ki-search event reports "ki-dialog"
    And the field contains "ki-dialog" with the results area still available

  # S3
  Scenario: Pending suggestions and results share the view
    Given search results show "Dialog guide"
    When the page marks suggestions as loading
    Then a named loading indicator appears with "Dialog guide" still visible

  # S4
  Scenario Outline: Auto mode places search according to the viewport
    Given an auto search bar in a viewport <width> pixels wide
    When the user focuses the search bar
    Then the search view is <presentation>

    Examples:
      | width | presentation                |
      |   599 | a full-screen modal dialog   |
      |   600 | docked below the search bar |

  # S5
  Scenario: Matching text is highlighted in suggestions
    Given search suggests "Dialog" for the query "dia"
    When the view opens
    Then the initial "Dia" in "Dialog" is emphasized

  # S6
  Scenario: Arrow keys activate suggestions without moving focus
    Given the focused search field is showing "Dialog" and "Drawer" suggestions
    When the user presses ArrowDown
    Then "Dialog" is the active suggestion
    And the search field retains keyboard focus

  # S7
  Scenario: Enter runs the active suggestion
    Given "Dialog" with query "ki-dialog" is the active suggestion
    When the user presses Enter
    Then one ki-search event reports "ki-dialog"

  # S8
  Scenario: Enter runs the typed query when no suggestion is active
    Given the search field contains "overlay" with no active suggestion
    When the user presses Enter
    Then one ki-search event reports "overlay"

  # S9
  Scenario: The first Escape clears the query
    Given the open search view contains the query "dialog"
    When the user presses Escape
    Then the field is empty and the view stays open
    And one ki-clear event is emitted

  # S10
  Scenario: Escape from an empty view returns focus to the bar
    Given the full-screen search view is open with an empty query
    When the user presses Escape
    Then the view closes and the collapsed search field has focus

  # S11
  Scenario: Recent searches can be removed with the keyboard
    Given the remove control for the recent search "button tokens" has focus
    When the user presses Enter
    Then "button tokens" leaves the recent-search group
    And focus returns to the search field

  # S12
  Scenario: The collapsed searchbar exposes a labelled landmark and field
    Given a collapsed search bar labelled "Search Kimen"
    When its accessibility semantics are queried
    Then there is a search landmark named "Search Kimen"
    And it contains a searchbox named "Search Kimen"

  # S13
  Scenario: Search exposes autocomplete and announces the suggestion count
    Given an open search view has suggestions and a labelled recent group
    When the page supplies three suggestions
    Then the expanded combobox controls the suggestion list
    And a polite region says "3 suggestions"

  # S14
  Scenario: Back leaves the named modal and returns focus
    Given the "Search Kimen" modal is open and the rest of the page is inert
    When the user activates Back
    Then the dialog closes and focus returns to the collapsed search field

  # S15
  Scenario: A named search contributes its query to the form
    Given a form has a search named "q" containing "dialog"
    When the form is submitted
    Then its form data includes "q" with value "dialog"

  # S16
  Scenario: Reset restores the initial search query
    Given a search field initially contained "tokens" and has been edited to "dialog"
    When its form is reset
    Then the field and form data both contain "tokens"

  # S17
  Scenario: An author can style the bar and view through tokens
    Given the theme assigns distinct custom background colors to the search bar and view
    When docked search opens
    Then both surfaces paint their assigned color

  # S18
  Scenario: The full-screen back control follows right-to-left direction
    Given a right-to-left page with full-screen search
    When the search view opens
    Then Back is at the right inline start of the search field

  # S19
  Scenario: Search retains a visible focus ring in forced colors
    Given forced colors are active on the page
    When the user tabs to search
    Then the focused bar has a visible system-color outline

  # S20
  Scenario: Search opens without motion under a reduced-motion preference
    Given the page requests reduced motion
    When the search view opens
    Then the search view is immediately displayed without animation

  # S21
  Scenario: Removal has a touch-sized target on a coarse pointer
    Given a coarse pointer and a search view with a removable recent search
    When the recent-search group appears
    Then the remove control offers a target of at least 44 by 44 pixels

  # S22
  Scenario: Removing a boolean override restores its default on state
    Given a search field with highlight set to "false"
    When the application removes the attribute
    Then the corresponding property reads true

  # S23
  Scenario: The onmars search bar follows the medium input
    Given an onmars page with a collapsed search bar
    When the pointer hovers over the bar
    Then the bar shows the medium input’s height, corner and surface
    And the bar shows its hover outline

  # S24
  Scenario: The onmars docked view follows the floating menu
    Given an onmars docked search with suggestions and recent queries
    When the view opens
    Then the view shows the menu’s surface, outline and elevation four pixels below the bar
    And its rows have the menu’s corner radius

  # S25
  Scenario: The onmars search bar is readable and operable on touch
    Given touch density, a coarse pointer and an onmars search bar with a query
    When the bar is displayed
    Then the query text is at least 16 pixels
    And the clear action offers a target of at least 44 by 44 pixels

  # S26
  Scenario: The onmars search bar shows the medium input’s focus ring
    Given an onmars search bar beside a medium input
    When each field receives focus in turn
    Then the bar shows the same focus ring, offset and halo as the input

  # S27
  Scenario: Onmars search actions follow the small icon button corner
    Given an onmars docked search with clear and a slotted voice action
    When the search actions are displayed
    Then their corners match the small icon button

  # S28
  Scenario: The hovered onmars bar follows the medium input
    Given an onmars search bar beside a medium input
    When the pointer hovers over each field in turn
    Then both fields show the same hover fill and edge

  # S29
  Scenario: The focused onmars bar follows the medium input fill
    Given an onmars search bar beside a medium input
    When each field receives focus in turn
    Then both fields show the same focused fill

  # S30
  Scenario: Onmars query typography follows the medium input
    Given an onmars search bar beside a medium input
    When both fields display entered text
    Then the text has the same size, weight and line height in both fields

  # S31
  Scenario: The onmars bar follows medium input density
    Given an onmars search bar with a clear action beside a medium input
    When both fields render at default, compact or touch density
    Then their heights and inline padding match
    And the clear action meets the density's minimum target

  # S32
  Scenario: Onmars docked rows follow menu items at each density
    Given an onmars docked search with a suggestion and a recent query beside a menu
    When both views open at default, compact or touch density
    Then their single-line options have the same height, padding and corners
    And their option text has the same size, weight and line height

  # S33
  Scenario: Onmars fullscreen actions follow the large icon button
    Given an onmars fullscreen search with a query beside a large icon button
    When the fullscreen view opens
    Then its back and clear actions have the large icon button’s size, corner and glyph size
    And each action offers a target of at least 44 by 44 pixels

  # S34
  Scenario Outline: The host can handle a search without form submission
    Given a search field in a form contains "Calendar" and the host <handling>
    When the user presses Enter
    Then one cancelable query event reports "Calendar"
    And <outcome>

    Examples:
      | handling                    | outcome                       |
      | lets the event proceed      | the form submits the query    |
      | cancels the query event     | the form stays unsubmitted    |
```
