# Tree

## Amendment — 2026-12-11

A tree can be made `reorderable`. People drag a row, or press Alt with the arrow keys, to ask for a move. The tree requests the move in a cancelable `ki-move` event and announces each step, as `ki-board` does, and leaves the markup to the host app. Moves may cross levels: a row lands before or after any other row, or inside a branch that already has items. A tree item also gets an `end` slot for a status word such as draft or published. The status describes the item and never becomes part of its name.

**Issue** #877

## Amendment — 2026-11-29

Visible rows have a configurable gap. In multiple selection, the checkbox uses the standard checkbox label gap. Double-clicking a row leaves no text selected, and dragging over the label still selects text.

**Issue** #411

**Components** `ki-tree` and `ki-tree-item`

Use Tree to browse a hierarchy, select files or categories, or follow links in
a nested navigation view. Use `ki-list` for a flat list.

## Scenario family coverage

| Family | Scenarios | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S20, S21, S24, S30, S33, S36, S37, S39, S41, S42, S43 | |
| Keyboard path | S8, S9, S10, S11, S12, S25, S31, S32, S38, S45 | |
| Assistive-tech outcome | S13, S14, S15, S26, S28, S34, S35, S40, S44, S46 | |
| Form participation | N/A | Tree reports selection and navigation for a hierarchy. It has no submitted value. |
| Theming | S16, S17, S18, S19, S22, S23, S27 | |

## Interpretations

- **Agent's choice, pending founder confirmation.** Items are nested directly in
  the default content. The item's own text is its label. The default tree name
  is English and can be overridden through `label`. The loading status has
  separate overridable English text.
- **Agent's choice, pending founder confirmation.** Single selection starts
  keyboard entry at the first visible selected item when present. Arrow keys
  and case-insensitive prefix type-ahead move focus independently of selection.
  Closed branches are skipped. Horizontal arrow keys follow text direction.
- **Agent's choice, pending founder confirmation.** Multiple mode uses
  `aria-checked` for the rendered check state, including mixed branches.
  Toggling a branch updates its enabled descendants. Descendant changes update
  ancestor check states. Disabled items stay discoverable by keyboard and
  retain their state. A disabled branch is skipped during a selection cascade.
- **Agent's choice, pending founder confirmation.** In navigation mode
  (`selection="none"`), rows with `href` provide native link navigation and
  selection semantics are absent. A branch's disclosure can operate separately
  from its destination. A linked row in a selectable tree selects on Space and
  can also navigate on Enter or pointer activation.
- **Agent's choice, pending founder confirmation.** The first expansion of an
  empty lazy branch emits `ki-load`. Adding children or clearing `lazy` ends
  the pending state. A collapsed branch hides its pending indicator and
  reopening it does not start a second request.
- **Agent's choice, pending founder confirmation.** Expansion, collapse and
  loading events identify the affected item. The selection change reports the
  current selected items. Application code owns loading and any follow-on
  commands. A guarded catalog action on the tree binds its selection change.
  The host application handles the three item lifecycle notifications.
- **Agent's choice, pending founder confirmation.** Fine-pointer rows and
  indentation use the reference's 2rem and 1.25rem defaults. Rows grow to
  Kimen's touch density minimum on coarse pointers.

## Gherkin

**2026-11-30** — A direct `a[href]` in the default slot supplies the native destination. Anchor-child navigation has no form participation.

```gherkin
Feature: Tree exposes an expandable hierarchy
  People browse nested files and categories, select entries, or follow links.

  # S1
  Scenario Outline: Pointer disclosure changes a branch
    Given the src branch is <initial> and contains ki-dialog.ts
    When the user clicks the src disclosure
    Then src becomes <result> and ki-dialog.ts is <visibility>
    And the tree reports a <event> event for src

    Examples:
      | initial  | result    | visibility | event       |
      | closed   | open      | visible    | ki-expand   |
      | open     | closed    | hidden     | ki-collapse |

  # S2
  Scenario: Single selection replaces the previous selection
    Given ki-dialog.ts is selected in the Files tree
    When the user selects README.md
    Then README.md is the only selected item
    And the tree reports README.md in a ki-selection-change event

  # S3
  Scenario Outline: Multiple selection summarizes enabled descendants
    Given src contains enabled items ki-dialog.ts and ki-button.ts
    And the branch starts <initial>
    When the user toggles <item>
    Then the branch is <result>
    And the tree reports <selected> as selected

    Examples:
      | initial   | item         | result  | selected                           |
      | unchecked | src          | checked | src, ki-dialog.ts and ki-button.ts |
      | checked   | ki-dialog.ts | mixed   | only ki-button.ts                  |

  # S4
  Scenario Outline: A lazy branch requests children once
    Given the empty lazy tokens branch is closed <history>
    When the user opens tokens
    Then a loading indicator appears under tokens
    And the tree reports <requests> new ki-load requests for tokens

    Examples:
      | history                   | requests |
      | for the first time        | one      |
      | with a request in progress | zero     |

  # S5
  Scenario Outline: Completing a lazy branch removes its loading status
    Given the open tokens branch is waiting for children
    When the host app <completion>
    Then the loading indicator disappears
    And tokens <result>

    Examples:
      | completion               | result                     |
      | adds semantic.json       | shows semantic.json        |
      | clears its lazy setting  | becomes an empty leaf      |

  # S6
  Scenario: A navigation tree follows a linked item
    Given the Files tree has selection disabled and README links to "#readme"
    When the user activates the README link
    Then the browser follows the "#readme" destination
    And the tree reports no selection change

  # S7
  Scenario: A disabled branch can be discovered without activation
    Given the disabled archive branch is focused and closed
    When the user presses Enter
    Then archive stays closed and unselected
    And the tree reports no expansion or selection event

  # S8
  Scenario: Tab enters a tree at its visible selected item
    Given the Files tree follows a focused control and ki-dialog.ts is its visible selected item
    When the user presses Tab
    Then ki-dialog.ts receives focus
    And the tree has one tab stop

  # S9
  Scenario Outline: Vertical navigation visits visible items without selecting
    Given Files shows the closed src branch, package.json and README.md in that order
    And focus is on <start>
    When the user presses <key>
    Then focus moves to <end>
    And selection is unchanged

    Examples:
      | start        | key       | end          |
      | src          | ArrowDown | package.json |
      | package.json | ArrowUp   | src          |
      | README.md    | Home      | src          |
      | src          | End       | README.md    |

  # S10
  Scenario Outline: Logical horizontal keys traverse a branch
    Given the Files tree reads <direction> and focus is on <start>
    When the user presses <key>
    Then <result>

    Examples:
      | direction     | start           | key        | result                            |
      | left to right | closed src      | ArrowRight | src opens and keeps focus         |
      | left to right | open src        | ArrowRight | ki-dialog.ts receives focus       |
      | left to right | open src        | ArrowLeft  | src closes and keeps focus        |
      | left to right | ki-dialog.ts    | ArrowLeft  | src receives focus                |
      | right to left | closed src      | ArrowLeft  | src opens and keeps focus         |
      | right to left | open src        | ArrowRight | src closes and keeps focus        |

  # S11
  Scenario: Type-ahead wraps across visible names
    Given Files shows package.json and the closed src branch before the focused README.md
    And src contains a hidden preview.ts
    When the user types "pa"
    Then focus moves to package.json

  # S12
  Scenario Outline: Activation keys select the focused item
    Given README.md is focused and unselected in the single-selection Files tree
    When the user presses <key>
    Then README.md is selected
    And the tree reports a selection change

    Examples:
      | key   |
      | Space |
      | Enter |

  # S13
  Scenario: Assistive technology can read the named hierarchy and its states
    Given Files contains open src with selected ki-dialog.ts and disabled archive
    When an assistive technology user inspects Files
    Then Files is named as a tree and src exposes an expanded level-one branch
    And ki-dialog.ts exposes a selected level-two leaf without an expandable state
    And archive is announced as disabled

  # S14
  Scenario: Assistive technology can distinguish partial selection
    Given the multiple-selection Files tree has one checked child under src
    And another child under src is unchecked
    When an assistive technology user inspects src
    Then Files exposes multiple selection
    And src is announced as partially checked

  # S15
  Scenario: The tree's accessible structure satisfies automated checks
    Given the Files tree contains selected, expanded, disabled and loading items
    When automated accessibility checks inspect Files
    Then no accessibility violations are reported

  # S16
  Scenario: Selection follows reassigned semantic colors
    Given the semantic colors for the selected surface and its text have been reassigned
    When the user selects README.md
    Then README.md is painted with the reassigned background and text colors

  # S17
  Scenario: System colors preserve focus and selection
    Given forced colors are active and README.md is selected
    When the user focuses README.md
    Then README.md has a visible focus indicator and a distinguishable selected state

  # S18
  Scenario: Reduced motion switches the disclosure without animation
    Given reduced motion is active and src is closed
    When the user opens src
    Then the disclosure changes direction without a transition

  # S19
  Scenario: Coarse pointers receive touch-sized rows
    Given the Files tree is on a coarse-pointer device
    When the tree renders
    Then its rows are at least 44 CSS pixels tall

  # Family: core behavior
  # S20
  Scenario: A double-click on a branch label leaves no text selected
    Given a closed branch in a navigation tree
    When the reader double-clicks its label
    Then the branch is closed and no text is selected

  # S21
  Scenario: A row label can be copied by dragging
    Given a tree item with a visible label
    When the reader drags across its label
    Then the dragged text is selected

  # Family: theming
  # S22
  Scenario: Adjacent visible rows have a configurable gap
    Given a tree with expanded, collapsed and hidden rows
    When the row gap is customized
    Then every pair of adjacent visible rows has the same configured gap

  # S23
  Scenario: The tree checkbox uses the standard checkbox label gap
    Given a tree in multiple selection mode and a standalone checkbox
    When both labels are displayed
    Then the box-to-label gap is the same

  # S24
  Scenario: Use a native destination before and after registration
    Given a tree row with a native destination in its default content
    When the page becomes interactive
    Then the same link remains available with its authored destination
    And the row creates no second navigation control

  # S25
  Scenario: Reach the native destination by keyboard
    Given a tree row with a native destination
    When the user tabs through the navigation
    Then the native link is the row's only tab stop
    And the arrow keys still move focus and expand and collapse branches

  # S26
  Scenario: Expose the native destination to assistive technology
    Given a tree row with a named native destination
    When the user explores the row with assistive technology
    Then the destination is announced as a link with its authored name
    And the containing tree item exposes its expansion and selection state

  # S27
  Scenario: Style the native and attribute destinations consistently
    Given a tree with native and attribute destinations
    When the theme styles the rows
    Then both modes use the same token-backed resting and interaction styles

  # S28
  Scenario: A disabled row prevents following its authored link
    Given a disabled tree row with a link to Archive
    When the user activates the Archive link
    Then the link is exposed as disabled and the destination does not open

  # S29
  Scenario: The in-flow surface follows the card
    Given an onmars tree showing Files
    When the component appears
    Then its frame draws the flat card surface and hairline

  # Family: reordering
  # S30
  Scenario Outline: Dragging a row requests its move
    Given the reorderable Files tree lists README.md, package.json and the closed src branch holding ki-dialog.ts
    When the user drags <item> onto <zone> of <target>
    Then the tree reports one ki-move event for <item> from <from> to <to>
    And the tree has not moved <item> itself

    Examples:
      | item         | zone              | target       | from            | to              |
      | README.md    | the lower half    | package.json | Files index 0   | Files index 1   |
      | package.json | the upper half    | README.md    | Files index 1   | Files index 0   |
      | README.md    | the middle        | src          | Files index 0   | src index 1     |

  # S31
  Scenario: Escape cancels a drag
    Given the user is dragging README.md over package.json in the reorderable Files tree
    When the user presses Escape
    Then the tree reports no ki-move event
    And Files announces "Move cancelled: README.md" and shows no drop indicator

  # S32
  Scenario Outline: Alt and the arrow keys request a move
    Given the reorderable Files tree lists open src holding ki-dialog.ts, then package.json and README.md
    And focus is on <item>
    When the user presses <key>
    Then the tree reports a ki-move event for <item> to <to>
    And <item> keeps focus once the host app has moved it

    Examples:
      | item         | key             | to            |
      | package.json | Alt+ArrowUp     | Files index 0 |
      | package.json | Alt+ArrowDown   | Files index 2 |
      | package.json | Alt+ArrowRight  | src index 1   |
      | ki-dialog.ts | Alt+ArrowLeft   | Files index 1 |

  # S33
  Scenario: A move that leaves the position unchanged is not requested
    Given src is the first row of the reorderable Files tree and has focus
    When the user presses Alt+ArrowUp
    Then the tree reports no ki-move event

  # S34
  Scenario: A keyboard move is announced
    Given package.json has focus in the reorderable Files tree
    When the user presses Alt+ArrowUp
    Then Files announces "Move requested: package.json to Files, position 1" politely

  # S35
  Scenario: A drag announces its pickup and each destination
    Given the reorderable Files tree lists README.md then package.json
    When the user drags README.md over the lower half of package.json
    Then Files announces "Picked up README.md"
    And Files announces "Files, position 2"

  # S36
  Scenario: A handler can refuse a move
    Given a ki-move handler on the reorderable Files tree cancels every request
    When the user presses Alt+ArrowDown on package.json
    Then Files announces "Move cancelled: package.json"

  # S37
  Scenario: A tree that is not reorderable offers no reordering
    Given the Files tree is not reorderable
    When the user drags README.md onto package.json
    Then the tree reports no ki-move event
    And Files makes no announcement

  # S38
  Scenario: Arrow keys still move focus in a reorderable tree
    Given README.md has focus in the reorderable Files tree
    When the user presses ArrowDown
    Then focus moves to the next visible row
    And the tree reports no ki-move event and no selection change

  # S39
  Scenario: Selecting a row still works in a reorderable tree
    Given the reorderable Files tree has no selected row
    When the user clicks README.md
    Then README.md is selected
    And the tree reports no ki-move event

  # S40
  Scenario: A reorderable row exposes its move shortcuts
    Given the reorderable Files tree lists package.json and a disabled archive
    When an assistive technology user inspects the rows
    Then package.json exposes the Alt and arrow key shortcuts
    And archive exposes none

  # S41
  Scenario: A disabled row cannot be dragged
    Given archive is disabled in the reorderable Files tree
    When the user drags archive onto package.json
    Then the tree reports no ki-move event

  # S42
  Scenario: A branch cannot be dropped into its own descendants
    Given open src holds ki-dialog.ts in the reorderable Files tree
    When the user drags src onto ki-dialog.ts
    Then the tree reports no ki-move event
    And no row shows a drop indicator

  # Family: end content
  # S43
  Scenario: A status word sits at the end of the row
    Given the Introduction item has the end content "draft"
    When the tree renders
    Then "draft" is shown after the Introduction label at the end of its row

  # S44
  Scenario: The end content describes the item without naming it
    Given the Introduction item has the end content "draft"
    When an assistive technology user inspects Introduction
    Then its name is "Introduction"
    And its description is "draft"

  # S45
  Scenario: Type-ahead ignores the end content
    Given the Introduction item has the end content "draft" and Index follows it
    When the user types "dr"
    Then focus stays where it was

  # S46
  Scenario: An item without end content has no description
    Given the Setup item has no end content
    When an assistive technology user inspects Setup
    Then Setup has no description
    And its row reserves no space at the end

  # S47
  Scenario: A tree box matches the checkbox
    Given a multiple-selection tree next to a checkbox
    When a row is checked, mixed or unchecked
    Then its box is painted as the checkbox in the same state
```

## Reordering and end content

- **Agent's choice, pending founder confirmation.** The tree never moves an
  item. Like `ki-board`, it emits a request and the host app updates its
  markup or data. The event is cancelable: refusing it announces the
  cancellation. Positions in `ki-move` are zero-based among the item children
  of one parent, and `to.index` counts after the item is taken out.
- **Agent's choice, pending founder confirmation.** Moves may cross levels. A
  pointer drop lands before or after a row, or inside a branch. An expanded
  branch offers the position before it and the start of its children. A
  collapsed branch also accepts a drop in its middle, which appends. Only a row
  that already has items accepts a drop inside. A row never lands inside itself.
- **Agent's choice, pending founder confirmation.** Alt with Up or Down moves
  the row among its siblings. Alt with the arrow toward the parent moves it
  out, after its parent. Alt with the arrow toward the children moves it into
  the previous sibling's children, last. The arrows follow reading direction.
  Plain arrows, type-ahead, Space and Enter are unchanged.
- **Agent's choice, pending founder confirmation.** Pointer reordering starts
  after the pointer moves six pixels, as in `ki-board`. Touch drags scroll
  the page, so touch reordering is left to assistive technology and the
  keyboard.
- **Agent's choice, pending founder confirmation.** The `end` slot is the
  item's description, not its name. The row names itself from the label only,
  type-ahead matches only the label, and the slot should hold no controls.

## Design derivation

The tree frame takes Card fill and corner. Actionable rows use the List Item press and an inset ring.
