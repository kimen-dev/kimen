# 306 · React Native navigation workflows

## Behavior

The toolbar groups authored actions and uses the native menu for actions named by an explicit label or string or number children. Composed names stay on the original control in the horizontally scrollable toolbar. The wizard keeps each step's fields mounted and collects portable values from every step when finishing. The user menu combines the native avatar and menu.

## Gherkin

```gherkin
Feature: Native navigation workflows
  Native toolbars, wizards and account menus preserve access to actions and progress.

  # S1
  Scenario: A narrow toolbar keeps actions available by name
    Given a native toolbar with statically named actions and actions named by composed content
    When the available width shrinks
    Then trailing actions with static names are available in More actions in their original order
    And actions named by composed content remain reachable by scrolling the toolbar horizontally

  # S2
  Scenario: Account dismissal restores screen-reader focus
    Given the user opened the native Account menu from the profile button
    When the screen reader invokes its escape action
    Then the menu closes and screen-reader focus returns to the profile button

  # S3
  Scenario: The wizard announces its new step and state
    Given Workspace is the current step and its required fields are answered
    When the user advances to Review
    Then the screen reader receives the Review heading and its current status

  # S4
  Scenario: Dismiss a menu while its actions are loading
    Given the toolbar or profile menu is still preparing its actions
    When the user requests dismissal
    Then the visible menu closes
    And the trigger stops reporting that it is loading
    And the actions stay closed when they are ready

  # S5
  Scenario: Read progress while the first wizard step is loading
    Given the first step of a wizard is defined by a schema
    When the wizard is displayed while its fields are loading
    Then the first heading and its progress are visible
    And progression is unavailable until the fields are ready
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S5 | Statically named actions can go into overflow. Composed names stay on horizontally scrollable controls. |
| Keyboard path | S2, S4 | Native dismissal and restoration supplement platform traversal. |
| Assistive-tech outcome | S2, S3, S4 | The native menu restores focus and the wizard describes progress. |
| Form participation | | The 218 matrix covers validation and aggregate submission. |
| Theming | | The reused web matrices cover native token composition. |

## Derived from

- [111-ki-toolbar](../111-ki-toolbar/feature.feature)
- [218-ki-wizard](../218-ki-wizard/feature.feature)
- [197-ki-user-menu](../197-ki-user-menu/feature.feature)

The toolbar uses the toolbar surface tokens with the native menu palette for overflow. The wizard derives its surface from the card and its navigation actions from button variants. The account menu uses the avatar, native menu row treatments and user-menu panel tokens.

## Native applicability

### ki-toolbar

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Actions sit on a rounded native surface. |
| S2 | Adapted | The host places the docked bar at the bottom. The bar uses bottom and inline insets and horizontal layout. |
| S3 | Applies | The floating FAB is a sibling of the toolbar action group. |
| S4 | Adapted | The host supplies vertical scroll offsets. The toolbar hides while scrolling down unless an action has focus. Horizontal scrolling reaches actions named by composed content. Only actions with an explicit label or string or number children can go into More actions. More actions exposes named Android disclosure actions for the current menu state. |
| S5 | Adapted | An upward host scroll restores the toolbar. |
| S6 | Adapted | Each enabled action is independently reachable in reading order. Directional traversal belongs to the platform. |
| S7 | Adapted | A vertical stack keeps each action independently reachable through platform traversal. |
| S8 | Adapted | The hardware keyboard uses platform traversal in authored order. |
| S9 | Adapted | Each enabled action is a platform focus stop. |
| S10 | Adapted | A focused toolbar action reveals the surface after hiding on scroll. |
| S11 | Adapted | A passive group name precedes the actions. A toggle exposes its checked state on native. |
| S12 | Adapted | The native theme group supplies the vibrant background and foreground. |
| S13 | Adapted | Native direction mirrors the horizontal toolbar. The platform traverses its actions. |
| S14 | Adapted | Increased contrast supplies the native edge. |
| S15 | Adapted | Scroll updates hide or show the toolbar immediately under reduced motion. |
| S16 | Adapted | Native action targets measure at least 44 dp in both axes. |
| S17 | Applies | The docked layout excludes the sibling FAB. |
| S18 | Adapted | Disabling an action leaves the other actions independently reachable. |
| S19 | Applies | The inline layout keeps vertical actions in the content flow. |
| S20 | Applies | Inline and floating share a corner radius and boundary. Floating adds elevation. |

### ki-wizard

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Next validates and advances, then reports the new current step and exposes the previous step as complete. The example with an authored HTML submit button applies on the web. |
| S2 | Adapted | Platform activation of Back works through the native action. |
| S3 | Adapted | The named step exposes a heading; navigation moves screen-reader focus to it. Hardware focus belongs to the platform. |
| S4 | Adapted | Native form validation exposes feedback and focuses the invalid field for screen readers. |
| S5 | Adapted | The native wizard group supplies the footer boundary. |
| S6 | Adapted | Finish reports the portable form values from every validated step, including repeat values and file descriptors. |
| S7 | Applies | The first step can arrive after mount without moving focus. |

### ki-wizard-step

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | The step remains mounted and keeps answers when the wizard advances or goes back. |
| S2 | Not applicable | The wizard owns the Back action. |
| S3 | Adapted | The visible step supplies the named heading and a native screen-reader focus target. |
| S4 | Adapted | The native form context validates a step and exposes the first invalid field. |
| S5 | Not applicable | The wizard owns the footer. |
| S6 | Adapted | The step provides portable form entries, including files, through its native controller. |
| S7 | Applies | Making an initial step visible does not focus its title. |

### ki-user-menu

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | The avatar opens the identity header and workspace action. Sign out comes last. |
| S2 | Applies | Workspace reports its selection to the host. |
| S3 | Adapted | The named appearance group reports the change. The native radio menu closes after selection and shows the checked choice on reopening. |
| S4 | Adapted | Android Back or Escape, iOS accessibility escape, and the explicit close action dismiss. The opener receives screen-reader focus and restores its Android expand action. Hardware focus belongs to the platform. |
| S5 | Adapted | The native component group supplies the panel surface. |
| S6 | Adapted | Platform activation of the final item reports sign-out. |
| S7 | Applies | Authored actions are plain menu items. |
| S8 | Adapted | An initially open OS modal does not request screen-reader focus. The OS owns focus when presenting a native window. |
| S9 | Adapted | Opening a mounted menu requests screen-reader focus on its first enabled action. Hardware order belongs to the platform. |
| S10 | Adapted | The native menu anchors to the current trigger layout and enters at the first enabled action. |
