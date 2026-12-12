# Action menu

**Issue** #352

**Component** `ki-menu`, with `ki-menu-item` and `ki-menu-group`

Use an anchored menu for row actions, overflow commands or account actions.
Use a select for a form value, navigation links for destinations, and a dialog
or page for a long action list.

## Scenario family coverage

| Family | Scenarios | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S16, S19, S24, S25 | |
| Keyboard path | S5, S6, S7, S8, S9, S10, S12, S20, S24 | |
| Assistive-tech outcome | S11, S13, S14, S19, S20, S23 | |
| Form participation | N/A | Menu actions report events and do not represent form values. |
| Theming | S15, S17, S18, S21, S22 | |

## Interpretations

- **Agent's choice, pending founder confirmation.** Radio items are exclusive within the same group, and ungrouped radios form one set. Plain and radio activation close and return focus to the trigger. A checkbox leaves focus in the menu.
- **Agent's choice, pending founder confirmation.** The filter matches a case-insensitive substring of the label, clears on close, and hides empty groups and redundant dividers. The overridable `filter-results-label` uses a `{count}` placeholder.
- **Agent's choice, pending founder confirmation.** The `label` prop names the action list. A legacy host `aria-label` still takes precedence over the trigger's accessible name when `label` is omitted. The filter and header sit outside the menu's composite role.
- **Agent's choice, pending founder confirmation.** Outside-pointer dismissal preserves the destination of the click. Tab and Shift+Tab continue from the trigger in its own tab order.
- **Agent's choice, pending founder confirmation.** Setting `open` directly displays the popup without requesting focus. Opening from the trigger moves focus into it.
- **Agent's choice, pending founder confirmation.** The reference's 14rem minimum width is bounded by the viewport. Fine-pointer rows start at 2rem and grow with coarse-pointer or explicit touch density. The menu uses a native manual popover and measured anchor geometry with flip and viewport clamping. It has no opening animation. Supporting text follows the contrast mode’s supporting-ink role.

## Founder amendment (2026-11-29)

- The filter uses a themed clear control named `Clear filter` by default. Tab
  from the nonempty field reaches the control, and Shift+Tab returns to the
  field. At the ends of this pair, Tab and Shift+Tab exit relative to the
  trigger. Clearing restores the list, the field focus and the results count.
- The filter shares the action inline inset. Its focus outline surrounds the
  header controls, and its divider has equal spacing on both sides.
- Menu group titles use dedicated block insets. The first action is at least
  as far from the title text as two adjacent action labels are from each other.
  This also applies after a divider.
- Lead decision (2026-11-29), applying the founder's intent: the focus outline
  is drawn on the filter row (`part="filter-row"`: search icon, field and
  clear control), never on the `header` part or its slotted content. The
  `header` part again holds only the header slot.

## MCP Apps bundle measurement

The same installed dependencies and Node 26 generated both documents. The
base was rebuilt from `3426765` in an isolated directory, and the candidate
was built with the three catalog components and their tokens.

| Document | Raw bytes | Gzip bytes | Brotli bytes |
| --- | ---: | ---: | ---: |
| Base | 644,380 | 148,220 | 120,302 |
| With Menu | 668,919 | 154,680 | 125,113 |
| Menu allowance | 24,539 | 6,460 | 4,811 |

## Gherkin

```gherkin
Feature: Menu runs actions from an anchored popup
  An action menu supports grouped commands and checkable choices.

  # S1
  Scenario: Selecting an action dismisses the menu
    Given the Actions menu is open
    When the user selects Rename
    Then the menu reports the value "rename" and closes

  # S2
  Scenario: A checkbox action stays open
    Given Pin to sidebar is checked and the menu is open
    When the user activates Pin to sidebar
    Then the menu reports "pin" as unchecked and stays open

  # S3
  Scenario: A radio action replaces the group's selection
    Given Compact is selected in the View group
    When the user selects Comfortable in that group
    Then the menu reports "comfortable" as checked and closes
    And Compact is unchecked

  # S4
  Scenario: A pointer can dismiss the menu from outside
    Given the Actions menu is open
    When the user clicks another control outside it
    Then the menu closes and that control receives focus

  # S5
  Scenario Outline: Trigger keys open the menu at an edge
    Given the closed Actions trigger is focused
    When the user presses <key>
    Then the menu opens with focus on <action>

    Examples:
      | key       | action |
      | Enter     | Rename |
      | Space     | Rename |
      | ArrowDown | Rename |
      | ArrowUp   | Delete |

  # S6
  Scenario Outline: Navigation moves through the menu actions
    Given the open menu has focus on <start>
    When the user presses <key>
    Then focus moves to <end>

    Examples:
      | start  | key       | end       |
      | Delete | ArrowDown | Rename    |
      | Rename | ArrowUp   | Delete    |
      | Rename | ArrowDown | Move to…  |
      | Delete | Home      | Rename    |
      | Rename | End       | Delete    |
      | Rename | p         | Pin to sidebar |

  # S7
  Scenario Outline: Activation keys select the focused action
    Given the open menu has focus on Rename
    When the user presses <key>
    Then the menu reports the value "rename" and closes

    Examples:
      | key   |
      | Enter |
      | Space |

  # S8
  Scenario: Escape returns focus to the trigger
    Given the open Actions menu has focus on Delete
    When the user presses Escape
    Then the menu closes and focus returns to the Actions trigger

  # S9
  Scenario Outline: Tab exits relative to the trigger
    Given focus is on an action in the open menu
    When the user presses <key>
    Then the menu closes and focus moves to <destination>

    Examples:
      | key       | destination         |
      | Tab       | the next control    |
      | Shift+Tab | the prior control   |

  # S10
  Scenario: Opening a filterable menu starts in the filter
    Given the Actions menu has a filter named "Filter actions"
    When the user opens the menu
    Then focus is in the "Filter actions" field

  # S11
  Scenario: Filtering announces the number of matches
    Given the "Filter actions" field is focused
    When the user types "PIN"
    Then Pin to sidebar is the only available action
    And a polite status reports one match

  # S12
  Scenario: Arrow Down moves from the filter to a match
    Given the filter has matched only Pin to sidebar
    When the user presses ArrowDown in the filter
    Then focus moves to Pin to sidebar

  # S13
  Scenario: A disabled action can be discovered without running
    Given the open Actions menu has focus on disabled Move to…
    When the user tries to activate Move to…
    Then the menu stays open and reports no selection
    And assistive technology exposes Move to… as disabled

  # S14
  Scenario: The trigger and menu expose their relationship
    Given the Actions trigger is associated with a grouped menu
    When the user opens the menu
    Then the trigger exposes a menu popup, its expanded state and the controlled menu
    And the menu exposes the Edit group and its checkable actions

  # S15
  Scenario: The menu surface follows the theme
    Given the raised surface semantic token has been reassigned
    When the user opens the menu
    Then the popup uses the reassigned surface color

  # S16
  Scenario: The menu flips when the preferred side has no room
    Given the Actions trigger is near the bottom of the viewport
    When the user opens the menu with bottom-start placement
    Then the menu appears above the trigger within the viewport

  # S17
  Scenario: The menu aligns to the logical inline edge
    Given the Actions trigger is on a right-to-left page
    When the user opens the menu with bottom-start placement
    Then the menu aligns to the trigger's right edge

  # Family: theming
  # S18
  Scenario: Menu surfaces can be themed by part and action state
    Given a menu with custom action, shortcut, filter and group label background tokens
    When the user navigates to a destructive action
    Then the menu paints each surface with the background for its part and state

  # S19
  Scenario: Clearing the filter restores the actions and focus
    Given the Actions menu is filtered to Pin to sidebar
    When the user activates Clear filter
    Then all actions return and the empty filter receives focus
    And a polite status reports the restored action count

  # S20
  Scenario: The clear control has a localizable name and keyboard access
    Given focus is in a nonempty filter with the clear control named "Reset actions"
    When the user presses Tab
    Then focus moves to the "Reset actions" button

  # S21
  Scenario: The filter uses the actions' inset and a shared focus outline
    Given a filterable Actions menu with a group after the filter
    When the user opens the menu
    Then the filter text uses the same inline inset as an action
    And the focus outline surrounds the search icon and filter controls
    And the divider has equal space above and below

  # S22
  Scenario: The menu group title leaves space for the first action
    Given a menu with a titled group immediately after a divider
    When the user opens the menu
    Then the title and first action have at least the text spacing of adjacent actions
    And the title uses the configured group insets

  # S23
  Scenario: The supplied label names the action list
    Given an Actions button with a menu labeled "Row actions"
    When the menu opens
    Then assistive technology announces the menu as "Row actions"

  # S24
  Scenario Outline: A chosen item reports itself before the menu does
    Given the Actions menu is open and both Rename and the menu are listened to
    When the user chooses Rename with the <input>
    Then Rename reports the value "rename" and then the menu reports "rename"

    Examples:
      | input    |
      | pointer  |
      | keyboard |

  # S25
  Scenario: A disabled item reports nothing
    Given the Actions menu is open and Move to is disabled and listened to
    When the user activates Move to
    Then neither Move to nor the menu reports an action
```

## Amendment (2026-12-11)

The chosen `ki-menu-item` also dispatches `ki-activate`, the library's
activation event name, with `{ value }`. It bubbles, is composed, fires for
pointer and keyboard activation alike, never fires for a disabled item and
arrives before the menu's own `ki-select`, which is unchanged. Declarative
tools such as htmx and Alpine can therefore bind each item. S24 covers the
order and both input modes; S25 covers disabled items.
