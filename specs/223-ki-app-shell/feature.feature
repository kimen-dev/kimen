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
