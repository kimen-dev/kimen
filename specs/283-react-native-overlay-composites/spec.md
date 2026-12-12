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

  # S7
  Scenario: A pending native FAB menu opens when its actions load
    Given the app asks to open the Create menu before its actions load
    When two actions become available
    Then the menu opens once and requests focus on its first action
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S5, S6, S7 | |
| Keyboard path | S2 | Android owns modal dismissal. |
| Assistive-tech outcome | S3 | |
| Form participation | | The notification and disclosure views have no form participation. |
| Theming | S4 | |

## Constitution impact

Article XII covers platform dismissal, traversal and native accessibility actions.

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

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-menu

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Selecting an action dismisses the menu. |
| S2 | Applies | A checkbox action stays open. |
| S3 | Applies | A radio action replaces the group's selection. |
| S4 | Applies | A pointer can dismiss the menu from outside. |
| S5 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S6 | Applies | Android directional focus follows visible enabled actions and wraps at the edges. |
| S7 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S8 | Adapted | Android Back and Escape, iOS accessibility escape or the named close action dismiss. The overlay restores screen-reader focus to its mounted opener. |
| S9 | Applies | A host portal keeps menu actions and surrounding app controls in the same native window. |
| S10 | Adapted | The native filter can be edited directly and receives screen-reader focus on presentation. |
| S11 | Applies | Filtering announces the number of matches. |
| S12 | Applies | Android Down from the filter targets the first available match without committing an action. |
| S13 | Adapted | The row exposes disabled state and cannot activate. Platform traversal decides whether to visit it. |
| S14 | Adapted | The invoker exposes iOS expanded state or a labeled Android disclosure action from the menu’s state. The menu runs the authored click callback and takes precedence over a canonical invoker’s destination and toggle state. The native surface exposes its menu role and uses the invoker’s resolved name when the menu has no label. This includes plain text in nested Views produced by a Pressable render function. Supply a menu or trigger label for opaque content. |
| S15 | Applies | The menu surface follows the theme. |
| S16 | Applies | The menu flips when the preferred side has no room. |
| S17 | Applies | The menu aligns to the logical inline edge. |
| S18 | Adapted | Native theme tokens style the corresponding surface and states. |
| S19 | Applies | Clearing the filter restores the actions and requests actual editor focus. |
| S20 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S21 | Adapted | Native theme tokens style the corresponding surface and states. |
| S22 | Not applicable | Covered by the native menu group. |
| S23 | Applies | An authored label names the native menu independently of the invoker. |
| S24 | Not applicable | The per-item event serves declarative DOM bindings (htmx, Alpine); native items report the choice through the menu callback. |
| S25 | Not applicable | The per-item event serves declarative DOM bindings (htmx, Alpine); native items report the choice through the menu callback. |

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
| S24 | Not applicable | The per-item event serves declarative DOM bindings (htmx, Alpine); native items report the choice through the menu callback. |
| S25 | Not applicable | The per-item event serves declarative DOM bindings (htmx, Alpine); native items report the choice through the menu callback. |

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
| S24 | Not applicable | The per-item event serves declarative DOM bindings (htmx, Alpine); native items report the choice through the menu callback. |
| S25 | Not applicable | The per-item event serves declarative DOM bindings (htmx, Alpine); native items report the choice through the menu callback. |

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
| S8 | Adapted | Outside touch and platform escape leave the modal pending. The named Close action dismisses the modal without reporting a decision. It stays pinned when the measured header fits within 40% of the viewport and scrolls with the preview when it needs more space. Close retains its view and focus across the change. |
| S9 | Adapted | The native dialog has a name and a polite platform announcement. |
| S10 | Adapted | Present the modal when input is needed; its entry receives native accessibility focus. |
| S11 | Not applicable | The native modal interrupts editing when the host presents it. |
| S12 | Applies | Approval is reported separately from KiForm submission and contributes no form data. |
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
| S17 | Adapted | With native pointer delivery enabled, a hovering pointer shows the variant hover fill, layer and elevation. |
| S18 | Adapted | Native pressed tokens supply the held state. |
| S19 | Adapted | Each authored shape keeps the native minimum target. |
| S20 | Applies | Material 3 preserves the default FAB geometry. |
| S21 | Adapted | With native pointer delivery enabled, the variant uses its configured hover and pressed fills and layers. |
| S22 | Adapted | With native pointer delivery enabled, the onmars primary and surface variants use the matching button hover fill and floating elevation. |
| S23 | Adapted | Platform keyboard press supplies feedback where the OS dispatches the press. |
| S24 | Adapted | With native pointer delivery enabled, the onmars secondary variant keeps its darker tint on hover and raises its elevation. |
| S25 | Adapted | Destinations use href or a separately authored native link. |
| S26 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S27 | Adapted | A native destination exposes link semantics. |
| S28 | Adapted | Native theme tokens style the corresponding surface and states. |
| S29 | Not applicable | There is no pre-registration HTML. |

### ki-fab-menu

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The actions stack above the close button. |
| S2 | Applies | Choosing an action closes the stack. |
| S3 | Applies | The scrim dismisses the menu. |
| S4 | Applies | The stack shows at most six actions. |
| S5 | Applies | With fewer than two actions, the named trigger stays visible, disabled and available to screen readers. Hardware traversal skips it, and the menu stays closed. |
| S6 | Adapted | Platform focus traverses the individually accessible actions in authored order. Activation selects. Hardware traversal is verified on device. |
| S7 | Applies | Android directional focus follows visible actions and wraps without invoking them. |
| S8 | Adapted | Android Back and Escape, iOS accessibility escape or the named close action dismiss. The overlay restores screen-reader focus to its mounted opener. |
| S9 | Not applicable | An OS modal contains platform traversal until dismissed. |
| S10 | Adapted | Native link actions use the host router or Linking. |
| S11 | Adapted | The scroll surface has the menu role and name. On iOS a named VoiceOver element sits beside the individually traversable actions. |
| S12 | Applies | The open trigger uses the primary color pair. |
| S13 | Applies | The close control aligns with its measured opener and actions use the side with more room along the same logical edge. If neither side can fit an action, the stack uses the safe viewport. Layout and window changes remeasure the anchor. |
| S14 | Adapted | The close control draws a themed resting outline against the modal backdrop. Actions draw a resting outline in increased contrast and on Android API 24–27. The two-stroke focus indicator follows the contrast preference. |
| S15 | Applies | Reduced motion allows the stack to open immediately. |
| S16 | Adapted | The close control keeps the native touch minimum as the action stack scrolls. |
| S17 | Applies | Removing a boolean override restores its default on state. |
| S18 | Adapted | With native pointer delivery enabled, the trigger raises and shades on hover. Press paint scales when motion is allowed. |
| S19 | Adapted | With native pointer delivery enabled, commands and links show their hover layer and elevation. Press paint scales when motion is allowed. |
| S20 | Applies | Each theme uses its own menu geometry. |
| S21 | Adapted | With native pointer delivery enabled, closed secondary uses menu trigger tokens. Closed primary and surface use their FAB variant tokens. The open trigger uses primary. |
| S22 | Adapted | With native pointer delivery enabled, commands and links use the state fill and layer tokens for their own variants. |
| S23 | Applies | Onmars default actions use the neutral secondary button palette. |
| S24 | Adapted | Stock React Native exposes a non-pointer activation without a held press lifecycle. The focus ring and action result provide feedback. |
| S25 | Adapted | Use href on a native item for its link role and destination. |
| S26 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S27 | Adapted | The native item exposes link semantics. |
| S28 | Adapted | Native theme tokens style the corresponding surface and states. |
| S29 | Not applicable | There is no pre-registration HTML. |
| S30 | Applies | An initially open menu in a host portal leaves the screen’s existing focus in place. |
| S31 | Adapted | Opening a loaded menu requests screen-reader focus on its registered first action. Stock React Native owns keyboard focus for generic controls. |
| S32 | Applies | An open request stays pending until the minimum action list mounts, then requests screen-reader focus on the first action when the surface is presented. |
| S33 | Adapted | For a loaded opening, the screen-reader focus request precedes the open callback. The host can request focus on its own editor in that callback. |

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
| S14 | Adapted | Actions draw a themed resting outline in increased contrast and on Android API 24–27, with a separate focus indicator. |
| S15 | Not applicable | The containing composite owns this behavior. |
| S16 | Adapted | The action itself maintains the native touch minimum. |
| S17 | Not applicable | The containing composite owns this behavior. |
| S18 | Not applicable | The containing composite owns this behavior. |
| S19 | Adapted | With native pointer delivery enabled, the command or link shows the hover layer and elevation. Press paint scales when motion is allowed. |
| S20 | Not applicable | The containing composite owns this behavior. |
| S21 | Not applicable | The containing composite owns this behavior. |
| S22 | Adapted | With native pointer delivery enabled, the action uses its variant hover and pressed fill and layer. |
| S23 | Applies | Onmars default actions use the neutral secondary button palette. |
| S24 | Adapted | Stock React Native exposes a non-pointer activation without a held press lifecycle. The focus ring and action result provide feedback. |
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
| S14 | Not applicable | The native notification feed owns the action and its nested surface. |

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
| S9 | Adapted | Use a native invoker element for an external bell. Its resolved name supplies the disclosure action label, including text from a Pressable render function. The sheet stays open when the invoker changes. |
| S10 | Adapted | A native modal contains platform traversal from its first presentation and requests screen-reader entry on the close action. |
| S11 | Adapted | When the modal is ready it requests screen-reader focus on its named entry once. Stock React Native owns keyboard focus for generic controls. |
| S12 | Not applicable | Moving to another React parent remounts the center. Replacing the bell on the same instance is covered by S9. |
| S13 | Adapted | Native filter buttons keep their selected state and the platform owns hardware focus. On show, the modal leaves screen-reader focus alone if a filter already received focus or activation in that opening. |
| S14 | Applies | The feed uses a smaller actionable-row corner within its native sheet. |

### ki-show-more

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Only offer expansion for long prose. |
| S2 | Adapted | Platform press and accessibility activation run the same guarded action. |
| S3 | Adapted | The button exposes its expanded state and follows the clipped content in reading order. React Native exposes no control-to-content relationship. |
| S4 | Applies | Reassign the output ink. |
| S5 | Adapted | Code preview takes literal text and reports its newline count. |
| S6 | Not applicable | Catalog validation remains in the guarded web renderer. |
