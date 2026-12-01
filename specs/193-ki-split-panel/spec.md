# Resize two panes

## Public API

Use `position`, `min` and `max` as percentages of the space left after the separator. `orientation="horizontal|vertical"` describes pane arrangement. The accessible name is `handle-label`. Use the first two unnamed elements or the `start` and `end` slots. Enter collapses or restores the start pane. `collapsed` is reflected and retains the expanded ratio in `position`. Listen for `ki-resize` with `{ position, collapsed }` to persist changes. Keyboard and menu changes emit immediately. Drags emit on completion. Arrow keys move by 2 percentage points, Shift by 10, and Home and End reach configured limits. Horizontal arrows follow the rendered direction.

The separator’s button opens a menu with the configured minimum and maximum, plus 25%, 50%, and 75% clamped to the configured range. The menu also collapses or restores either pane at its last expanded position. Localize the menu with `menu-label`, `minimum-label`, `position-25-label`, `position-50-label`, `position-75-label`, `maximum-label`, `collapse-start-label`, `restore-start-label`, `collapse-end-label`, and `restore-end-label`.

`end-collapsed` is reflected and retains `position`. If both collapse flags are set programmatically, the start pane takes precedence. The resize event also exposes `endCollapsed: true` while the end pane is collapsed. Save `endCollapsed ?? false` with the other fields. A zero-sized pane leaves the tab order. If a programmatic resize hides the focused pane, focus moves to the separator.

## Derived from

The separator divider uses `ki-divider`. The rounded grip comes from the `ki-switch` thumb and the active boundary from the control outline. The separator’s accessible range includes zero for a collapsed start pane and extends to 100 when the end pane is collapsed. Home and End reach the expanded limits. The native trigger uses the `ki-icon-button` xs quaternary tokens, and its actions use `ki-menu` and `ki-menu-item`. Panes use the surrounding `ki-card` surface without an added frame.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S5, S6 | |
| Keyboard path | S2, S5 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | This component does not submit form data. |
| Theming | S4 | |

## Gherkin scenarios

```gherkin
Feature: Resize two panes with ki-split-panel

  # S1
  Scenario: Resize with a captured pointer
    Given a ticket split with limits of 30 and 70 percent
    When the reader drags the handle past the maximum
    Then the start pane stops at 70 percent and the committed ratio is reported

  # S2
  Scenario: Reach a limit by keyboard
    Given a focused horizontal split handle
    When the reader presses End
    Then the start pane grows to the configured maximum

  # S3
  Scenario: Expose the primary pane and ratio
    Given a split labeled Resize ticket list
    When assistive technology inspects the handle
    Then the focusable separator exposes its name, orientation, current value and controlled pane

  # S4
  Scenario: Reassign the grip ink
    Given a split panel with its grip ink overridden
    When the reader views the handle
    Then the grip uses the reassigned ink

  # S5
  Scenario: Collapse and restore from the handle
    Given a focused handle with the start pane collapsed from 40 percent
    When the reader presses Enter
    Then the start pane is visible again at 40 percent

  # S6
  Scenario: Resize or change pane visibility without dragging
    Given a split panel with a resize menu on its separator
    When the reader selects a position or a pane action by click or tap
    Then the split moves to that position or collapses or restores the chosen pane
    And the resulting split is reported
```
