# Native overlay primitives

## Behavior

Native overlays use platform dismissal and focus. A drawer asks its host
before closing. Anchored content uses native window measurements. Feedback
uses the native accessibility and application lifecycle APIs.

## Gherkin

```gherkin
Feature: Native overlay primitives
  Native screens present dialogs, sheets, anchored content and feedback.

  # S1
  Scenario: A modal handles the Android dismissal request
    Given a modal with focus on its named close action
    When Android requests dismissal
    Then the modal asks to close once
    And focus returns to the opener when the modal leaves

  # S2
  Scenario: VoiceOver can dismiss a modal
    Given an iOS modal with a named close action
    When the user performs the accessibility escape action
    Then the modal asks to close once

  # S3
  Scenario: A veto protects the drawer during dismissal
    Given an open drawer whose application vetoes dismissal
    When the drawer receives a close request
    Then the application receives the close reason once
    And the drawer remains presented

  # S4
  Scenario: The safe area constrains an anchored overlay
    Given a trigger near an inset screen edge
    When the user opens its popover
    Then the measured panel fits inside the usable screen area

  # S5
  Scenario: A long press reveals supplementary information
    Given a trigger that already has an activation action
    When the user long presses the trigger
    Then the tooltip shows its content next to the trigger
    And the original action does not run

  # S6
  Scenario: A queued message announces when it becomes visible
    Given a toaster with a message waiting for a visible place
    When an active toast is dismissed
    Then the newly visible toast announces its title and message

  # S7
  Scenario: A device motion preference suppresses overlay motion
    Given a device that requests reduced motion
    When a modal is presented
    Then its content appears at its final position without movement

  # S8
  Scenario: Large text can wrap within the modal
    Given the device uses 200 percent text scaling
    When a dialog with a long title opens
    Then its title is allowed to wrap
    And its scrollable body remains available

  # S9
  Scenario: An iOS overlay respects the safe area after rotation
    Given an iOS modal using either system or application insets
    When the screen rotates to an orientation the application supports
    Then the measured panel fits inside the updated usable screen area

  # S10
  Scenario: An Android drawer respects the available system-bar bounds
    Given a fitted or edge-to-edge Android window
    When a bottom drawer opens
    Then it fits within the fitted window or the host's complete inset snapshot
    And without a snapshot in edge-to-edge mode it reserves the measured status-bar
      height with a 24 dp minimum and 48 dp at the bottom, plus 48 dp
      on each inline edge for landscape windows
    And exact display cutout bounds require the host's complete inset snapshot

  # S11
  Scenario: An open iOS drawer keeps its draft when the inset source changes
    Given a focused edited input in an open drawer with system or application insets
    When the application changes to the other inset source
    Then the input keeps its draft and focus
    And the drawer respects the insets from the selected source

  # S12
  Scenario: An iOS drawer opens inside the native safe area
    Given an iOS window without application insets
    When a bottom drawer opens
    Then its first layout uses the system safe-area container

  # S13
  Scenario: An open Android modal keeps its window when host insets change
    Given a focused edited input in an open Android drawer
    When the application changes its inset snapshot
    Then the modal keeps its initial window mode and the input keeps its draft and focus
    And only an edge-to-edge window applies the host snapshot

  # S14
  Scenario: A centred dialog centres in the window
    Given a device whose safe area leaves an inset on one side
    When the user opens a centred dialog
    Then the dialog centres in the window and keeps clear of the top and bottom insets

  # S15
  Scenario: A full-screen overlay fills the window
    Given a device with safe-area insets on its edges
    When a full-screen dialog opens
    Then its surface reaches every edge of the window and its content stays inside the safe area

  # S16
  Scenario: A picker opens against the field that opened it
    Given a select field on the screen
    When the user opens it
    Then the options panel opens below the field at the field's width, or above it when there is no room below

  # S17
  Scenario: A modal scrim darkens the page in both schemes
    Given a page in the dark scheme
    When a modal dialog opens
    Then the scrim darkens the page behind it, as the web dialog's backdrop does

  # S18
  Scenario: A centred dialog keeps its corners and fills its confirm action
    Given a centred dialog with a confirm action
    When it opens
    Then its header follows the dialog's rounded corners
    And the confirm action is filled as the dialog's primary action

  # S19
  Scenario: A full-screen dialog holds close, title and confirm in one bar
    Given a phone-width screen
    When a full-screen dialog opens
    Then the close action, the heading and the confirm action share one row

  # S20
  Scenario: A date or time picker opens against its whole field
    Given a date field whose calendar button sits at the end of the field
    When the user opens the calendar
    Then the panel opens against the whole field at its width, or wide enough for the calendar when the field is narrower, and stays on the screen
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S3, S4, S5, S9, S10, S11, S12, S13, S14, S15, S16, S20 | |
| Keyboard path | S1 | Android Modal owns hardware dismissal. |
| Assistive-tech outcome | S2, S6 | |
| Form participation | | None of these native views is a form control. |
| Theming | S7, S8, S17, S18, S19 | |

## Constitution impact

Article XII covers these native adaptations. iOS uses the named close action,
allowed scrim presses and accessibility escape on the modal container. Android
uses the Modal dismissal callback for both Back and hardware Escape.

## Derived from

- `ki-alert` reuses [011-ki-alert](../011-ki-alert/feature.feature).
- `ki-dialog` reuses [012-ki-dialog](../012-ki-dialog/feature.feature).
- `ki-drawer` reuses [103-ki-drawer](../103-ki-drawer/feature.feature).
- `ki-popover` reuses [080-ki-popover](../080-ki-popover/feature.feature).
- `ki-progress` reuses [015-ki-progress](../015-ki-progress/feature.feature).
- `ki-toast` reuses [049-ki-toast](../049-ki-toast/feature.feature).
- `ki-toaster` reuses [049-ki-toast](../049-ki-toast/feature.feature).
- `ki-tooltip` reuses [013-ki-tooltip](../013-ki-tooltip/feature.feature).

Modal and fixed overlays use a complete window snapshot from the host’s theme
provider when supplied. All four edges are required, with logical inline edges. iOS otherwise uses the core safe-area view. With host
insets at mount, Android modals extend behind the system bars and inset their content.
A fitted modal keeps the system-fitted bounds when a host snapshot arrives.
The window mode stays fixed throughout the presentation. Enforced edge-to-edge windows reserve the status bar and bottom navigation bar. Landscape estimates also reserve both side edges because the system can place the navigation bar on either side. Anchored panels continue
to measure and clamp to the resulting content area.

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-alert

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The alert presents its message with the tone's appearance. |
| S2 | Applies | An optional heading introduces the message. |
| S3 | Applies | Dismissing the alert removes it and notifies the page. |
| S4 | Applies | A non-dismissible alert offers no dismiss control. |
| S5 | Applies | Unknown tone values fall back to the default. |
| S19 | Applies | Clearing the dismissed state shows the alert again. |
| S6 | Adapted | Use native focusable buttons and native activation. Hardware traversal is checked on device. |
| S7 | Adapted | Use native focusable buttons and native activation. Hardware traversal is checked on device. |
| S8 | Adapted | Use native focusable buttons and native activation. Hardware traversal is checked on device. |
| S16 | Applies | The app supplies the successor through onDismissFocus. On iOS, activating Dismiss requests it after the alert leaves even without a focus event. |
| S9 | Adapted | Expose a native live message separately from the interactive controls and decorative glyph. |
| S10 | Adapted | Expose a native live message separately from the interactive controls and decorative glyph. |
| S17 | Adapted | Expose a native live message separately from the interactive controls and decorative glyph. |
| S18 | Adapted | Expose a native live message separately from the interactive controls and decorative glyph. |
| S11 | Applies | The dismiss control is exposed as a named button. |
| S12 | Applies | The dismiss label is overridable for localization. |
| S13 | Applies | A second theme restyles the alert through tokens alone. |
| S14 | Applies | The alert honors a forced dark scheme. |
| S15 | Applies | Alert content follows the document's writing direction. |
| S20 | Applies | The alert paints its content as one flat card. |
| S21 | Applies | A slotted icon leads the heading in a round 24px frame. |
| S22 | Applies | An alert without an icon reserves no space for one. |
| S23 | Applies | Slotted actions sit in a row after the message. |
| S24 | Applies | An alert without actions reserves no space for them. |
| S25 | Applies | Activating an action leaves the alert in place. |
| S26 | Applies | Every tone keeps the same anatomy and wears its own colors. |
| S35 | Applies | Without an icon the heading leaves room for the dismiss control. |
| S27 | Adapted | Use native focusable buttons and native activation. Hardware traversal is checked on device. |
| S28 | Adapted | When a focus event identified the authored action, prop-driven dismissal requests the successor without emitting ki-dismiss. On stock iOS the host owns that handoff because generic view focus events are feature-gated. [iOS focus events](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1739) [Default flags](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h#L151) |
| S29 | Adapted | Expose a native live message separately from the interactive controls and decorative glyph. |
| S30 | Adapted | Expose a native live message separately from the interactive controls and decorative glyph. |
| S31 | Applies | A theme flattens the shell and the card into one box through tokens alone. |
| S32 | Applies | Icon, dismiss control and actions follow a right-to-left document. |
| S33 | Applies | The info alert edge and icon remain visible in increased contrast. |
| S34 | Applies | Reduced transparency makes the shell opaque and keeps the card's elevation. |
| S36 | Applies | A non-neutral alert without an icon draws its tone's glyph. |
| S37 | Applies | A slotted icon replaces the tone's glyph. |
| S38 | Applies | An alert can stack its icon above its text. |
| S39 | Applies | The icon leads the message when an alert has no heading. |
| S40 | Applies | The alert message uses the active theme body weight. |

### ki-dialog

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Use a native Modal, move focus into its container and isolate the accessible modal subtree. |
| S2 | Adapted | The host closes through the open prop. Footer actions remain authored React content. |
| S3 | Applies | Clicking the backdrop does not close the dialog by default. |
| S4 | Applies | Opt-in backdrop dismissal closes the dialog. |
| S5 | Adapted | Normalize unsupported fullscreen values to the default presentation. |
| S15 | Adapted | The host closes through the open prop. Footer actions remain authored React content. |
| S19 | Adapted | The host reopens through the open prop after platform Escape. The first native dismissal reports its own opening ID and leaves the next decision available to confirm. |
| S25 | Adapted | The native onShow callback announces confirmed presentations. A change in the open prop updates desired visibility. Rerenders with an unchanged prop preserve the latest dismissal. The latest host instruction takes effect after the exit and native dismissal settle. Pending actions are discarded on close, and a closing presentation cannot receive entry focus. The platform owns native modal stacking. |
| S17 | Not applicable | Native uses JavaScript booleans. There is no markup attribute reflection. |
| S6 | Adapted | Request screen-reader focus on modal entry while the panel is fully opaque. Hardware traversal remains platform-owned and is checked on device. |
| S7 | Adapted | The native modal owns traversal. Verify forward and backward hardware traversal on device. |
| S21 | Not applicable | HTML tabindex does not apply to native views. The OS owns traversal as in S7. |
| S22 | Not applicable | Native views have no shadow roots or HTML slots. |
| S23 | Not applicable | HTML audio and video controls are browser-owned. Native media components are excluded by spec 277. |
| S24 | Not applicable | HTML image-map links have no native view equivalent. |
| S8 | Adapted | Android Back and Escape, or iOS VoiceOver escape and the close action, dismiss the modal. Restore screen-reader focus to the explicit opener and check hardware return on device. iOS hardware Escape falls outside the pure-JavaScript baseline. |
| S9 | Adapted | Use a native Modal, move focus into its container and isolate the accessible modal subtree. |
| S20 | Adapted | Render the description as visible text and expose it as an accessibility hint on the dialog and its initial header target. Preserve the heading as the name. |
| S10 | Adapted | Use a native Modal, move focus into its container and isolate the accessible modal subtree. |
| S11 | Applies | A second theme restyles the dialog through tokens alone. |
| S12 | Applies | The dialog honors a forced dark scheme. |
| S13 | Applies | Dialog actions follow the document's writing direction. |
| S14 | Adapted | Use token-driven transitions and skip motion when the device requests it. |
| S18 | Applies | The compact onmars footer leaves room for the keyboard focus indicator. |
| S26 | Not applicable | Native views do not pass text alignment to their children, so fields in a dialog keep their own start alignment. |

### ki-dialog fullscreen

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The layout switches at 600 dp. Confirm aligns to the header in fullscreen and to the footer in centered mode through the same mounted action. Authored content keeps its parent. |
| S2 | Applies | Always-fullscreen fills a wide modal window. |
| S3 | Applies | The default modal remains centered in a narrow window. |
| S4 | Adapted | The header stays fixed when it fits within 40% of the measured viewport. A taller header scrolls with the form. The heading and actions remain mounted and retain focus across the change. |
| S5 | Adapted | The native presentation requests screen-reader focus through initialFocus or the heading target. Responsive changes preserve mounted action and content targets. |
| S6 | Adapted | The platform dismissal callback asks the host before closing. |
| S7 | Adapted | The fullscreen close action asks the host before closing. |
| S8 | Adapted | Completion restores screen-reader focus to the opener or through restoreFocus. |
| S9 | Not applicable | Sequential hardware navigation is owned by the native modal and the platform. There are no DOM footer insertion or Shift+Tab hooks. |
| S10 | Adapted | Confirm calls the host once and leaves the modal open. Native views have no form submission default. |
| S11 | Applies | Reduced motion presents the final layout immediately. |
| S12 | Not applicable | CSS forced colors and its focus indicator rules are web platform features. |
| S13 | Applies | Native layout direction places Close at inline start and Confirm at inline end. |
| S14 | Applies | Both header actions meet the native touch size minimum. |
| S15 | Adapted | The fullscreen and centered panels and their actions use native theme tokens at both widths. |
| S16 | Not applicable | Native views have no HTML image maps or shadow-root focus scopes. |

### ki-drawer

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Use the open prop and native controls. Ask the host for synchronous permission before closing. |
| S2 | Applies | A drawer follows the selected edge and text direction. |
| S3 | Applies | A non-modal drawer keeps the page usable. |
| S4 | Adapted | Use the open prop and native controls. Ask the host for synchronous permission before closing. |
| S5 | Adapted | Only a deliberate downward handle gesture requests dismissal. A scrim press uses its own responder. |
| S6 | Adapted | Only a deliberate downward handle gesture requests dismissal. A scrim press uses its own responder. |
| S7 | Adapted | The native modal contains traversal. The first enabled authored action receives screen-reader focus, and a TextInput also receives input focus. The modal restores screen-reader focus to the explicit opener. Android Back and Escape use the close guard. iOS uses the close action and VoiceOver escape. Hardware focus return remains platform-owned and is checked on device. |
| S8 | Adapted | Use native button activation and a named modal surface with a token-backed touch target. |
| S9 | Adapted | Use native button activation and a named modal surface with a token-backed touch target. |
| S10 | Adapted | Override the native theme or pass a supported dp, px, rem or percentage length. Side drawers use the requested width. A bottom drawer applies the cap on the block axis. Percentages use the inset content box. |
| S11 | Adapted | Keep the reduced-motion surface at its final position and the panel opaque during motion. |
| S12 | Applies | The raised drawer boundary and Close label remain visible in increased contrast. |
| S13 | Adapted | Use native button activation and a named modal surface with a token-backed touch target. |
| S14 | Adapted | Android Back or hardware Escape uses Modal dismissal. iOS hardware Escape is unavailable in the pure-JavaScript baseline. VoiceOver escape and the named action close it. Scrim dismissal respects the configured opt-in and the close veto. |
| S15 | Adapted | Android Back or hardware Escape uses Modal dismissal. iOS hardware Escape is unavailable in the pure-JavaScript baseline. VoiceOver escape and the named action close it. Scrim dismissal respects the configured opt-in and the close veto. |
| S16 | Adapted | **Device check.** Start a press in the drawer and release it on the scrim. The drawer stays open. |
| S17 | Adapted | Android Back or hardware Escape uses Modal dismissal. iOS hardware Escape is unavailable in the pure-JavaScript baseline. VoiceOver escape and the named action close it. Scrim dismissal respects the configured opt-in and the close veto. |
| S18 | Applies | Clicking the page leaves a non-modal drawer open. |
| S19 | Applies | **Device check.** Focus Next state with VoiceOver or TalkBack and activate it to show the initially open non-modal drawer. Focus stays on Next state, and Page action remains reachable and operable with the drawer open. |
| S20 | Not applicable | Native views are never detached and reattached. A remount creates a new instance, which opens with entry focus as in S7. |
| S21 | Not applicable | Native views cannot be moved while they open. Reparenting remounts the view, which opens with entry focus as in S7. |

### ki-popover

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Use a native trigger identified by the reviewed React mapping and a light-dismiss backplane. |
| S2 | Adapted | Use a native trigger identified by the reviewed React mapping and a light-dismiss backplane. |
| S3 | Adapted | Once positioned, the first enabled editor or action receives screen-reader focus. An editor also receives input focus. The named close button is the screen-reader fallback. |
| S4 | Adapted | Restore screen-reader focus to the owned trigger after Android Back or Escape, or iOS close and VoiceOver escape. Hardware return remains platform-owned and is checked on device. |
| S5 | Applies | A host portal keeps the anchored surface and neighboring controls in the same native window. |
| S6 | Applies | A host portal exposes the named dialog without OS modality. The invoker exposes its expanded state. |
| S7 | Adapted | A plain toggletip stays inline and announces its text. The same trigger remains available and keeps focus. |
| S8 | Adapted | Measure the usable viewport and resolve logical placement for inline and modal panels. An iOS toggletip stays inside the measured safe area. |
| S9 | Applies | Follow a semantic surface override. |
| S10 | Adapted | Flip or clamp in the native viewport, then place an inline panel relative to its trigger without taking focus. |
| S11 | Adapted | Use a native trigger identified by the reviewed React mapping and a light-dismiss backplane. |
| S12 | Applies | A form inside the open popover submits only its named search field. |
| S13 | Adapted | The same trigger toggles the inline panel closed. The modal backplane handles outside presses for interactive popovers. |

### ki-progress

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The indicator fills to the task's completed fraction. |
| S2 | Applies | The circular shape presents the same progress as a ring. |
| S3 | Adapted | Expose a passive progressbar without hardware focus and omit its current value while activity is indeterminate. |
| S4 | Applies | Out-of-range values clamp to the track's bounds. |
| S5 | Applies | Unknown appearance values fall back to defaults. |
| S6 | Adapted | Expose a passive progressbar without hardware focus and omit its current value while activity is indeterminate. |
| S13 | Applies | The indicator follows the task as it advances. |
| S14 | Applies | Malformed numbers fall back to safe defaults. |
| S15 | Adapted | Expose a passive progressbar without hardware focus and omit its current value while activity is indeterminate. |
| S7 | Adapted | Expose a passive progressbar without hardware focus and omit its current value while activity is indeterminate. |
| S8 | Applies | The progress exposes its name, role and current value. |
| S9 | Adapted | Expose a passive progressbar without hardware focus and omit its current value while activity is indeterminate. |
| S10 | Applies | A second theme restyles the progress through tokens alone. |
| S11 | Applies | The progress honors a forced dark scheme. |
| S12 | Applies | The bar fills along the document's writing direction. |

### ki-toast

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The tone lives in the icon alone. |
| S2 | Applies | The toast is a flat raised surface with a hairline edge. |
| S3 | Adapted | Use the supplied time. Android may extend it using the system recommendation. iOS releases identical queued announcements on fallback and uses timers whenever completion is ambiguous. |
| S4 | Adapted | The existing default supplies the countdown. Native accessibility may hold or extend it. |
| S5 | Applies | A toast that needs the person never leaves on its own. |
| S6 | Adapted | Pause remaining time for native interaction or when the app leaves the foreground. |
| S7 | Adapted | Pause remaining time for native interaction or when the app leaves the foreground. |
| S8 | Adapted | Pause remaining time for native interaction or when the app leaves the foreground. |
| S9 | Applies | The dismiss button removes the toast and says so. |
| S10 | Applies | Activating the action runs it and the toast leaves. |
| S11 | Applies | A toast that is not dismissible has no dismiss button. |
| S12 | Adapted | An explicit false reset reopens the same instance and starts a second full countdown. |
| S13 | Applies | Unknown tone values fall back to the neutral appearance. |
| S14 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S15 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S16 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S17 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S18 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S19 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S20 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S21 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S46 | Applies | Removing a boolean override restores its default on state. |
| S22 | Adapted | Native controls retain reading order and support platform activation. |
| S23 | Adapted | Pause remaining time for native interaction or when the app leaves the foreground. |
| S24 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S25 | Applies | Android Back dismisses the focused toast once. VoiceOver escape dismisses it and requests the successor even without a focus event. The named Dismiss control is also available. |
| S26 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S44 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S45 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S27 | Adapted | Announce the title and message through AccessibilityInfo and expose native urgency. |
| S28 | Adapted | Announce the title and message through AccessibilityInfo and expose native urgency. |
| S29 | Adapted | Announce the title and message through AccessibilityInfo and expose native urgency. |
| S30 | Applies | The dismiss button is named Dismiss. |
| S31 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S32 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S33 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S34 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S35 | Applies | A second theme restyles the toast through tokens alone. |
| S36 | Applies | The toast honors a forced dark scheme. |
| S37 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S38 | Not applicable | The toaster owns this stack behavior. See its matrix. |
| S39 | Applies | Native paints the themed fill, linear gradient and heading font. Token-derived elevation supports Android API 24–27. |
| S40 | Adapted | Use no movement under the reduced-motion preference. |
| S41 | Applies | Reduced transparency keeps the toast opaque and raised. |
| S42 | Applies | The toast edge and icon remain visible against the raised fill in increased contrast. |
| S43 | Applies | Touch density gives the toast's controls touch-sized targets. |
| S47 | Applies | The onmars toast and alert share neutral dismiss ink. |
| S48 | Adapted | With native pointer delivery enabled, dismiss and quaternary icon controls share rest and hover fill, border and shadow, with the toast retaining its themed glyph ink. |
| S49 | Applies | The toast message uses the active theme body weight. |

### ki-toaster

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S2 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S3 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S4 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S5 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S6 | Adapted | Native engagement pauses the stack and preserves the remaining time. |
| S7 | Adapted | Native engagement pauses the stack and preserves the remaining time. |
| S8 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S9 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S10 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S11 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S12 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S13 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S14 | Applies | The toaster stacks toasts in arrival order in its corner. |
| S15 | Applies | The placement chooses the edge and the side of the stack. |
| S16 | Applies | Unknown placement values fall back to the bottom end. |
| S17 | Adapted | Mount at the full-window root, size against the window and safe area, and pass through touches outside the native stack. |
| S18 | Applies | The toaster shows its newest toasts and queues the older ones. |
| S19 | Applies | A queued toast comes back when a place frees, with its full time. |
| S20 | Adapted | The host raises a toast by adding a keyed React child. |
| S21 | Adapted | Mount at the full-window root, size against the window and safe area, and pass through touches outside the native stack. |
| S46 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S22 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S23 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S24 | Not applicable | The Expo Go baseline has no global F6 shortcut. |
| S25 | Adapted | Android Back or VoiceOver escape requests screen-reader focus on the next visible dismiss action and calls the screen-owned keyboard handoff. VoiceOver escape works without a focus event. |
| S26 | Adapted | After the queue commits an explicit iOS dismissal or a dismissal with recorded focus, the outlet requests screen-reader focus on the next visible dismiss action and calls the screen-owned keyboard handoff. |
| S44 | Adapted | Pin the focused native toast until its control loses focus. |
| S45 | Adapted | Pin the focused native toast until its control loses focus. |
| S27 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S28 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S29 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S30 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S31 | Applies | The built-in words are overridable for localization. |
| S32 | Adapted | Expose a named native group while the stack has visible children. |
| S33 | Applies | An empty toaster exposes nothing. |
| S34 | Applies | A queued toast is not exposed until its turn. |
| S35 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S36 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S37 | Applies | Toasts follow a right-to-left document. |
| S38 | Applies | The toaster's distance from the viewport edges comes from tokens. |
| S39 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S40 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S41 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S42 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S43 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S47 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S48 | Not applicable | The individual toast owns this behavior. See its matrix. |
| S49 | Not applicable | The separately rendered toast owns message typography. |

### ki-tooltip

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | With native pointer delivery enabled, the pointer reveals supplementary text after the themed show delay. Touch hold or supported hardware focus reveals the hint on a stock host. |
| S2 | Adapted | With native pointer delivery enabled, leaving the hover region hides the tooltip after the themed hide delay. On a stock host, releasing the touch or moving focus dismisses the corresponding preview. |
| S3 | Applies | Unknown placement values fall back to the default. |
| S12 | Adapted | With native pointer delivery enabled, the trigger, crossing area and bubble form a continuous hover region. Slow crossings and hovering the bubble keep the preview open. On a stock host, the preview is available through touch hold or supported focus. |
| S13 | Applies | An empty label never shows a tooltip. |
| S14 | Adapted | Clamp the measured preview and respect the native reduced-motion setting. |
| S4 | Adapted | Android hardware focus reveals the tooltip. On iOS, long press reveals it and the trigger retains its accessibility hint. iPhone Fabric gates View focus events behind the internal `enableImperativeFocus` flag. |
| S5 | Applies | Android Back, VoiceOver escape and the named accessibility action dismiss the active preview. |
| S6 | Adapted | Android blur hides the focused tooltip. On iOS, releasing a touch hold hides the preview after its delay. iPhone Fabric gates View blur events behind the internal `enableImperativeFocus` flag. |
| S15 | Not applicable | A touch bubble has no page-wide keyboard shortcut. |
| S16 | Applies | Android Modal consumes the first Back on the active tooltip and preserves the dialog. A second Back can close the dialog. |
| S7 | Adapted | Android hardware focus or a long press reveals supplementary content. The trigger exposes supplemental text as an accessibility hint. |
| S8 | Adapted | The duplicate visual preview stays out of the accessibility tree. The trigger owns the hint. |
| S9 | Applies | A second theme restyles the tooltip through tokens alone. |
| S10 | Applies | The tooltip honors a forced dark scheme. |
| S11 | Applies | Logical placements follow the document's writing direction. |
| S17 | Adapted | Clamp the measured preview and respect the native reduced-motion setting. |

[React Native’s iPhone Fabric focus events](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1877-L1903) · [Default flag value](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h#L160-L162)
