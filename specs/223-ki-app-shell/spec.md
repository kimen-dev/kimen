# Application shell

Use spec 223 for a responsive application frame with persistent access to its routes.

## Public API

- `collapse-at` is a CSS length and defaults to `760px`. The available inline size controls the change. The desktop layout begins at the breakpoint.
- The trailing complementary region shows while the host has a child with `slot="aside"` (observed, and read from the server markup, so the first paint includes it) or while the `aside` attribute is set. The attribute forces the region even when the slot is empty; removing the content hides it only when the attribute is off. `--ki-app-shell-aside-padding` insets its content (default the content padding) and `--ki-app-shell-aside-size` sets its column's inline size (default `auto`, the track's content size). `label` names the application group when supplied. `aside-label` names the aside.
- The default slot accepts a native `main` or content for the shell's main landmark. Named slots are `header`, `nav`, `mobile-nav`, `aside` and `skip`. A `ki-sidebar` in `nav` supplies the wide navigation and is projected into the compact drawer. The optional `ki-mobile-nav` shows primary routes on compact screens alongside the drawer trigger.
- `collapsed` is the reflected sidebar state. A shell write sets the sidebar state silently. A sidebar toggle also emits `ki-app-shell-change` with `{ collapsed }`.
- `skip-label` and `navigation-label` localize the built-in skip link, drawer name and drawer trigger. `close-navigation-label` localizes the close action.
- Supply native header, route anchors, main and a skip anchor in the initial document for the static layout. Compact drawer and icon rail interactions enhance it after registration.

The reflected sidebar state, its event, mobile and static skip slots, and label props extend the card to cover responsive interaction and localization. Author-provided mobile navigation makes the choice of a few primary routes explicit.

## Derived from

| Part | Source |
| --- | --- |
| Wide navigation and collapse | `ki-sidebar` and its own toggle |
| Compact overlay and focus restoration | `ki-drawer` |
| Compact destinations | `ki-mobile-nav` |
| Header, height and actions | `ki-top-nav` app bar, `ki-button` xl height, `ki-icon-button` for opening navigation |
| Main and aside | Base page surface, `ki-card` hairline, display typography for page headings |
| Skip action | Native anchor using `ki-link` ink and the standard focus ring |

The built-in onmars top bar uses the 56px shell header height. The skip action uses the link tokens for its color, type and pointer states. When an authored aside has no accessible name of its own, the shell supplies its `aside-label`.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S4, S7, S8, S9, S10, S11, S12, S13, S16 | |
| Keyboard path | S2, S5, S8, S9 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | Application regions and navigation carry no form value. |
| Theming | S6, S14, S15 | |

## Gherkin scenarios

```gherkin
Feature: ki-app-shell frames a multi-screen application
  Applications keep their header, navigation and content available across layout changes.

  # S1
  Scenario: Collapsing the sidebar preserves the navigation
    Given a wide application shell with collapsible navigation
    When the user collapses the sidebar
    Then the sidebar continues to expose its destinations
    And the shell reflects the new collapsed state and reports it once

  # S2
  Scenario: The skip link moves keyboard focus to the main landmark
    Given the application's skip link is focused
    When the user presses Enter
    Then the main content receives focus

  # S3
  Scenario: The shell exposes its application landmarks
    Given a page-level shell with sidebar, content and aside beside an authored banner, slotted app bar or built-in app bar
    When assistive technology inspects the shell
    Then it exposes the banner, named navigation, main and complementary landmarks

  # S4
  Scenario: The shell offers a drawer at narrow widths
    Given the application shell is narrower than its collapse breakpoint
    When the user opens navigation
    Then the drawer exposes the same destinations as the wide sidebar
    And the drawer receives focus

  # S5
  Scenario: Closing the drawer returns focus to navigation's trigger
    Given the navigation drawer is open
    When the user presses Escape
    Then the drawer closes
    And its trigger regains focus

  # S6
  Scenario: The shell follows the application's surface token
    Given the shell is on a page with a customized base surface
    When the user views the application
    Then the shell uses the customized surface

  # S7
  Scenario: A compact shell exposes the optional mobile destinations
    Given a shell with a mobile navigation bar and a custom collapse breakpoint
    When the application becomes narrower than that breakpoint
    Then the mobile bar exposes its primary destinations
    And the desktop sidebar leaves the tab order

  # S8
  Scenario: Static application markup remains usable before registration
    Given unenhanced application markup with native landmarks, links and a skip link
    When the user follows the skip link
    Then the main content receives focus
    And the navigation destinations remain links

  # S9
  Scenario: A breakpoint crossing preserves focus on a sidebar destination
    Given a sidebar destination has focus in a wide application
    When the application becomes narrower than its collapse breakpoint
    Then that destination keeps focus in the navigation drawer

  # S10
  Scenario: The aside region opens when content arrives
    Given a shell with no aside content
    When the application adds content to the aside slot
    Then the complementary region appears with that content

  # S11
  Scenario: The aside region closes when its content is removed
    Given a shell showing aside content without the aside attribute
    When the application removes the aside content
    Then the complementary region disappears

  # S12
  Scenario: The aside attribute shows the region without content
    Given a shell with the aside attribute and an empty aside slot
    When the user views the application
    Then the complementary region is shown

  # S13
  Scenario: Server markup includes the aside region
    Given server-rendered markup with aside content and no aside attribute
    When the markup is rendered before any script runs
    Then the complementary region is already in the first paint

  # S14
  Scenario: The aside padding follows its token
    Given a shell showing aside content and a customized aside padding
    When the user views the application
    Then the aside content is inset by the customized padding rather than the main area's

  # S15
  Scenario: The aside size follows its token
    Given a shell showing aside content and a customized aside size
    When the user views the application
    Then the aside column takes the customized inline size

  # S16
  Scenario: The aside content moves under the main area at narrow widths
    Given a shell showing aside content in a wide layout
    When the application becomes narrower than its collapse breakpoint
    Then the aside region sits below the main area

  # S17
  Scenario: The drawer shows a collapsed sidebar expanded
    Given a narrow application shell whose sidebar is collapsed
    When the user opens navigation
    Then the drawer shows the destinations with their names
    And the collapsed state is kept without being reported
```
