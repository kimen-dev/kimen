# Native overlay composites

## Behavior

Native screens present menus and decisions, surface floating actions, group notifications, and disclose long output.

## Gherkin

```gherkin
Feature: Native overlay composites
  Native overlays expose actions and disclosure state through platform controls.

  # S1
  Scenario: A menu without an invoker appears at the bottom of the screen
    Given a menu with a named action and no invoker
    When the application presents the menu
    Then the action is available in a bottom sheet

  # S2
  Scenario: The operating system can dismiss the action stack
    Given an open floating action stack
    When Android requests dismissal
    Then the stack closes and reports completion once

  # S3
  Scenario: Platform accessibility actions retain notification identity
    Given notifications "release" and "build" with an action named "Archive"
    When assistive technology archives "build"
    Then the application receives the action and the "build" identifier once

  # S4
  Scenario: A disclosure responds to the device motion preference
    Given a long output on a device with reduced motion enabled
    When the reader expands the output
    Then the remaining text appears without animation

  # S5
  Scenario: A pending approval gives feedback
    Given a confirmation whose application has received the approval
    When the application is still responding
    Then the approval shows a loading state
    And the person cannot report another decision

  # S6
  Scenario: The floating action clears the usable screen edge
    Given a floating action with a host-provided bottom inset
    When the application draws the floating action
    Then the action fits above the inset with a 56 dp touch target
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S5, S6 | |
| Keyboard path | S2 | Android owns modal dismissal. |
| Assistive-tech outcome | S3 | |
| Form participation | | The notification and disclosure views have no form participation. |
| Theming | S4 | |

## Constitution impact

Article XII covers platform dismissal, traversal, measured layout and native accessibility actions.

## Derived from

- `ki-menu` reuses [081-ki-menu](../081-ki-menu/feature.feature). Menu and popover supply the panel and row paint; input supplies the filter.
- `ki-menu-group` reuses [081-ki-menu](../081-ki-menu/feature.feature). Menu group supplies heading ink and section rhythm.
- `ki-menu-item` reuses [081-ki-menu](../081-ki-menu/feature.feature). Menu item supplies row paint; checkbox and radio supply the selection marks.
- `ki-confirmation` reuses [098-ki-confirmation](../098-ki-confirmation/feature.feature). Dialog supplies the modal; button and checkbox supply decisions and preference.
- `ki-fab` reuses [104-ki-fab](../104-ki-fab/feature.feature). FAB supplies variant and geometry; button supplies the press and focus treatment.
- `ki-fab-menu` reuses [128-ki-fab-menu](../128-ki-fab-menu/feature.feature). FAB supplies the trigger; menu supplies the native action surface.
- `ki-fab-menu-item` reuses [128-ki-fab-menu](../128-ki-fab-menu/feature.feature). FAB menu item supplies the action geometry and label.
- `ki-notification` reuses [198-ki-notification-center](../198-ki-notification-center/feature.feature). Notification center supplies body, actor, unread and action treatments.
- `ki-notification-center` reuses [198-ki-notification-center](../198-ki-notification-center/feature.feature). Notification center supplies the feed surface and the grouped layout.
- `ki-show-more` reuses [190-ki-show-more](../190-ki-show-more/feature.feature). Show more supplies text and label ink; button supplies the control treatment.

## Native applicability

### ki-menu

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Selecting an action dismisses the menu. |
| S2 | Applies | A checkbox action stays open. |
| S3 | Applies | A radio action replaces the group's selection. |
| S4 | Applies | A pointer can dismiss the menu from outside. |
| S5 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S6 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S7 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S8 | Adapted | Android Back and Escape, iOS accessibility escape or the named close action dismiss. The overlay restores screen-reader focus to its mounted opener. |
| S9 | Not applicable | An OS modal contains platform traversal until dismissed. |
| S10 | Adapted | The native filter can be edited directly and receives screen-reader focus on presentation. |
| S11 | Applies | Filtering announces the number of matches. |
| S12 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S13 | Adapted | The row exposes disabled state and cannot activate. Platform traversal decides whether to visit it. |
| S14 | Adapted | The invoker exposes expanded state and the native surface exposes its menu role. |
| S15 | Applies | The menu surface follows the theme. |
| S16 | Applies | The menu flips when the preferred side has no room. |
| S17 | Applies | The menu aligns to the logical inline edge. |
| S18 | Adapted | Native theme tokens style the corresponding surface and states. |
| S19 | Adapted | Clear restores the actions and requests screen-reader focus on the filter. |
| S20 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S21 | Adapted | Native theme tokens style the corresponding surface and states. |
| S22 | Not applicable | Covered by the native menu group. |
| S23 | Applies | An authored label names the native menu independently of the invoker. |

### ki-menu-group

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The containing composite owns this behavior. |
| S2 | Not applicable | The containing composite owns this behavior. |
| S3 | Not applicable | The containing composite owns this behavior. |
| S4 | Not applicable | The containing composite owns this behavior. |
| S5 | Not applicable | The containing composite owns this behavior. |
| S6 | Not applicable | The containing composite owns this behavior. |
| S7 | Not applicable | The containing composite owns this behavior. |
| S8 | Not applicable | The containing composite owns this behavior. |
| S9 | Not applicable | The containing composite owns this behavior. |
| S10 | Not applicable | The containing composite owns this behavior. |
| S11 | Not applicable | The containing composite owns this behavior. |
| S12 | Not applicable | The containing composite owns this behavior. |
| S13 | Not applicable | The containing composite owns this behavior. |
| S14 | Not applicable | The containing composite owns this behavior. |
| S15 | Not applicable | The containing composite owns this behavior. |
| S16 | Not applicable | The containing composite owns this behavior. |
| S17 | Not applicable | The containing composite owns this behavior. |
| S18 | Not applicable | The containing composite owns this behavior. |
| S19 | Not applicable | The containing composite owns this behavior. |
| S20 | Not applicable | The containing composite owns this behavior. |
| S21 | Not applicable | The containing composite owns this behavior. |
| S22 | Adapted | The visual group heading is static text outside the action traversal. |
| S23 | Not applicable | The containing menu owns its accessible name. |

### ki-menu-item

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The containing composite owns this behavior. |
| S2 | Applies | A checkbox action stays open. |
| S3 | Applies | A radio action replaces the group's selection. |
| S4 | Not applicable | The containing composite owns this behavior. |
| S5 | Not applicable | The containing composite owns this behavior. |
| S6 | Not applicable | The containing composite owns this behavior. |
| S7 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S8 | Not applicable | The containing composite owns this behavior. |
| S9 | Not applicable | The containing composite owns this behavior. |
| S10 | Not applicable | The containing composite owns this behavior. |
| S11 | Not applicable | The containing composite owns this behavior. |
| S12 | Not applicable | The containing composite owns this behavior. |
| S13 | Adapted | Disabled state is exposed and the guarded action rejects activation. |
| S14 | Not applicable | The containing composite owns this behavior. |
| S15 | Not applicable | The containing composite owns this behavior. |
| S16 | Not applicable | The containing composite owns this behavior. |
| S17 | Not applicable | The containing composite owns this behavior. |
| S18 | Adapted | Native theme tokens style the corresponding surface and states. |
| S19 | Not applicable | The containing composite owns this behavior. |
| S20 | Not applicable | The containing composite owns this behavior. |
| S21 | Not applicable | The containing composite owns this behavior. |
| S22 | Not applicable | The containing composite owns this behavior. |
| S23 | Not applicable | The containing menu owns its accessible name. |

### ki-confirmation

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | A destructive request explains the action before the person decides. |
| S2 | Applies | Approval reports the person's explicit conversation preference. |
| S3 | Applies | Refusal reports only the refusal. |
| S4 | Applies | A decision is reported once while the host is responding. |
| S5 | Applies | A resolved request shows its outcome, actor and time. |
| S6 | Applies | A new request starts without conversation permission. |
| S7 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S8 | Adapted | Outside touch and platform escape leave the modal pending. The named close action dismisses presentation without reporting a decision. |
| S9 | Adapted | The native dialog has a name and a polite platform announcement. |
| S10 | Adapted | Present the modal when input is needed; its entry receives native accessibility focus. |
| S11 | Not applicable | The native modal interrupts editing when the host presents it. |
| S12 | Not applicable | There is no browser form submission or association. |
| S13 | Adapted | Native theme tokens style the corresponding surface and states. |
| S14 | Applies | Right-to-left placement follows the reading direction. |
| S15 | Adapted | Native increased contrast supplies boundaries and action paint. |
| S16 | Adapted | Native theme tokens style the corresponding surface and states. |
| S17 | Applies | Touch density gives both decisions room to tap. |
| S18 | Applies | An incomplete proposal cannot be approved. |
| S19 | Applies | Development reports a pending confirmation without both decision labels. |
| S20 | Not applicable | Catalog validation runs in the catalog. |
| S21 | Not applicable | The description list belongs to Display B; hosts may compose native Text and View details. |
| S22 | Applies | The tool identifier belongs to the question's header. |
| S23 | Adapted | Platform press and accessibility activation run the same guarded action. |

### ki-fab

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Each size preserves its authored shape within the native 56 dp minimum target. |
| S2 | Applies | An extended FAB can use a supplied icon. |
| S3 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S4 | Adapted | The host reports a downwards offset through its scroll callback. |
| S5 | Adapted | The host reports an upwards offset through its scroll callback. |
| S6 | Adapted | The host can reserve bottom content space to clear the floating action. |
| S15 | Applies | Turning off scroll collapse restores the label. |
| S7 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S8 | Adapted | The destination is a native link and uses the provider router or Linking. |
| S9 | Applies | The control has a name and a decorative glyph. |
| S10 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S11 | Applies | Theme tokens set the default fill and ink. |
| S12 | Applies | Fixed placement follows the inline end in right-to-left layouts. |
| S13 | Applies | With reduced motion the change to icon-only is immediate. |
| S14 | Applies | Compact density preserves a roomy touch target. |
| S16 | Adapted | Native increased contrast styles boundaries and focus. |
| S17 | Not applicable | Web pointer hover is outside the touch contract. |
| S18 | Adapted | Native pressed tokens supply the held state. |
| S19 | Adapted | Each authored shape keeps the native minimum target. |
| S20 | Applies | Material 3 preserves the default FAB geometry. |
| S21 | Adapted | Native pressed paint follows theme tokens. |
| S22 | Not applicable | Web pointer hover is outside the touch contract. |
| S23 | Adapted | Platform keyboard press supplies feedback where the OS dispatches the press. |
| S24 | Not applicable | Web pointer hover is outside the touch contract. |
| S25 | Adapted | Destinations use href or a separately authored native link. |
| S26 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S27 | Adapted | A native destination exposes link semantics. |
| S28 | Adapted | Native theme tokens style the corresponding surface and states. |
| S29 | Not applicable | There is no pre-registration HTML. |

### ki-fab-menu

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The guarded close button stays mounted and accessible during layout and resize. It receives one screen-reader entry focus request per logical opening, including a reopen during the exit animation. The window and host inset give it an immediate bounded position. At the first visible frame the button uses the qualified opener or the usable bottom-end fallback. A fallback stays there until the viewport or action set changes. An opener can move to the fallback once. |
| S2 | Applies | Choosing an action closes the stack. |
| S3 | Applies | The scrim dismisses the menu. |
| S4 | Applies | The stack shows at most six actions. |
| S5 | Applies | The trigger is unavailable with fewer than two actions. |
| S6 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S7 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S8 | Adapted | Android Back and Escape, iOS accessibility escape or the named close action dismiss. The overlay restores screen-reader focus to its mounted opener. |
| S9 | Not applicable | An OS modal contains platform traversal until dismissed. |
| S10 | Adapted | Native link actions use the host router or Linking. |
| S11 | Adapted | The native menu and individual actions expose their roles and names. |
| S12 | Applies | The open trigger uses the primary color pair. |
| S13 | Applies | The stack opens on the side with more usable room, choosing below on a tie. The opener needs room for the full themed gap and the first action measured at the opener's panel width. The first visible frame commits the placement with the measurements then available. A fallback stays fixed within the current viewport and action set. An opener can fall back once if it loses qualification. The stack uses the panel's rendered width for anchoring. Both the panel and the close button clamp to the current usable area on both axes. The latest safe-area child layout defines the usable bounds in modal coordinates, including when it arrives before a window resize. The outer modal measurement must match both window dimensions within 1 dp before measuring the child to refine window coordinates. Every change to the ordered action identities clears the current action measurement and placement decision, including a return to an earlier set. The fallback reserves the greater of the themed action height and the native touch minimum until the first action reports layout. It trims vertical padding before the gap and caps inline padding to fit the action. If height is insufficient, the stack scrolls with the gap and both paddings at zero. |
| S14 | Adapted | Native increased contrast supplies boundaries and focus. |
| S15 | Applies | Reduced motion allows the stack to open immediately. |
| S16 | Adapted | The fallback maintains the native touch minimum when it fits. A shorter usable viewport bounds the target. |
| S17 | Applies | Removing a boolean override restores its default on state. |
| S18 | Adapted | A held touch shows the trigger variant’s active fill and layer. Web hover and scale are outside the native control states. |
| S19 | Adapted | A held touch shows the active fill and layer for each command and link variant. Web hover and scale are outside the native control states. |
| S20 | Applies | Each theme uses its own menu geometry. |
| S21 | Adapted | Closed secondary uses the menu trigger tokens. Closed primary and surface use their FAB variant tokens. All open triggers use primary. |
| S22 | Adapted | Commands and links use the active fill and layer tokens for their own variant. |
| S23 | Applies | Onmars default actions use the neutral secondary button palette. |
| S24 | Adapted | RN 0.88 hardware Space and Enter activate through the native non-pointer click without held paint. The focus ring and action result provide feedback. Device verification is pending. |
| S25 | Adapted | Use href on a native item for its link role and destination. |
| S26 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S27 | Adapted | The native item exposes link semantics. |
| S28 | Adapted | Native theme tokens style the corresponding surface and states. |
| S29 | Not applicable | There is no pre-registration HTML. |
| S30 | Adapted | A native modal contains platform traversal from its first presentation and requests screen-reader focus on the in-modal close control. |
| S31 | Adapted | Programmatic opening uses the same modal entry. The close control receives the screen-reader focus request and native traversal reaches the actions. |
| S32 | Not applicable | Native React children mount with the action list. Opening requires at least two authored actions. |
| S33 | Adapted | The open event reports the state change. The operating system's modal show event controls accessibility entry, and the platform owns hardware focus. |

### ki-fab-menu-item

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The containing composite owns this behavior. |
| S2 | Applies | Choosing an action closes the stack. |
| S3 | Not applicable | The containing composite owns this behavior. |
| S4 | Not applicable | The containing composite owns this behavior. |
| S5 | Not applicable | The containing composite owns this behavior. |
| S6 | Not applicable | The containing composite owns this behavior. |
| S7 | Applies | Vertical navigation moves among the actions. |
| S8 | Not applicable | The containing composite owns this behavior. |
| S9 | Not applicable | The containing composite owns this behavior. |
| S10 | Adapted | Native link actions use the host router or Linking. |
| S11 | Adapted | Each action exposes its own name and role. |
| S12 | Not applicable | The containing composite owns this behavior. |
| S13 | Not applicable | The containing composite owns this behavior. |
| S14 | Not applicable | The containing composite owns this behavior. |
| S15 | Not applicable | The containing composite owns this behavior. |
| S16 | Adapted | The action itself maintains the native touch minimum. |
| S17 | Not applicable | The containing composite owns this behavior. |
| S18 | Not applicable | The containing composite owns this behavior. |
| S19 | Adapted | A held touch shows the active fill and layer for each command and link variant. Web hover and scale are outside the native control states. |
| S20 | Not applicable | The containing composite owns this behavior. |
| S21 | Not applicable | The containing composite owns this behavior. |
| S22 | Adapted | Native pressed paint follows the action variant. |
| S23 | Applies | Onmars default actions use the neutral secondary button palette. |
| S24 | Adapted | RN 0.88 hardware Space and Enter activate through the native non-pointer click without held paint. The focus ring and action result provide feedback. Device verification is pending. |
| S25 | Adapted | Use href on a native item for link semantics. |
| S26 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S27 | Adapted | A destination uses the native link role. |
| S28 | Adapted | Native theme tokens style the corresponding surface and states. |
| S29 | Not applicable | There is no pre-registration HTML. |
| S30 | Not applicable | The containing modal owns initial entry focus. |
| S31 | Not applicable | The containing modal owns programmatic entry focus. |
| S32 | Not applicable | Native items are React children and require no upgrade after mount. |
| S33 | Not applicable | The containing modal owns entry focus and the open event. |

### ki-notification

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The containing composite owns this behavior. |
| S2 | Not applicable | The containing composite owns this behavior. |
| S3 | Not applicable | The containing composite owns this behavior. |
| S4 | Adapted | The row exposes custom accessibility actions with the same stable notification identifier. Visible secondary buttons are keyboard-focusable and hidden from screen readers. |
| S5 | Adapted | Unread state contributes to the row name while the row remains one accessibility element. |
| S6 | Applies | The panel follows the consumer surface. |
| S7 | Not applicable | The containing composite owns this behavior. |
| S8 | Applies | An authored notification supplies its title. |
| S9 | Not applicable | The containing composite owns this behavior. |
| S10 | Not applicable | The notification center owns initial modal entry. |
| S11 | Not applicable | The notification center owns programmatic entry. |
| S12 | Not applicable | The notification center owns the bell and the modal. |
| S13 | Not applicable | The notification center owns the feed filters. |

### ki-notification-center

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The bell opens grouped notifications. |
| S2 | Applies | The unread filter selects unread items. |
| S3 | Applies | Mark all read announces the result. |
| S4 | Adapted | The row exposes custom accessibility actions with the same stable notification identifier. Visible secondary buttons are keyboard-focusable and hidden from screen readers. |
| S5 | Applies | Unread notifications have a distinct accessible name. |
| S6 | Adapted | Native theme tokens style the corresponding surface and states. |
| S7 | Adapted | Android Back and Escape, iOS accessibility escape or the named close action dismiss. The overlay restores screen-reader focus to its mounted opener. |
| S8 | Applies | An authored notification supplies its title. |
| S9 | Adapted | Use a native invoker element for an external bell. The sheet stays open when that element changes. |
| S10 | Adapted | A native modal contains platform traversal from its first presentation and requests screen-reader entry on the close action. |
| S11 | Adapted | A programmatic opening exposes the named dialog and requests screen-reader entry on its close action. |
| S12 | Not applicable | Moving to another React parent remounts the center. Replacing the bell on the same instance is covered by S9. |
| S13 | Adapted | Native filter buttons keep their selected state and the platform owns hardware focus. On show, the modal leaves screen-reader focus alone if a filter already received focus or activation in that opening. |

### ki-show-more

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Only offer expansion for long prose. |
| S2 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S3 | Adapted | The button exposes its expanded state and follows the clipped content in reading order. React Native exposes no control-to-content relationship. |
| S4 | Applies | Reassign the output ink. |
| S5 | Adapted | Code preview takes literal text and reports its newline count. |
| S6 | Not applicable | Catalog validation remains in the guarded web renderer. |
