# React Native display composites

**Feature** `279-react-native-display-content`

## Gherkin

```gherkin
Feature: Native display composites
  Native screens present grouped content, records, choices and visual data.

  # S1
  Scenario: A card accessibility tap activates its action once
    Given a native action card named "Open project" with a separate footer action
    When the reader activates the card using its accessibility action
    Then the project action runs once and the footer action remains independently available

  # S2
  Scenario: A description row can expose an interactive value
    Given a record contains a "Run" field with a "View logs" link
    When the reader reaches the field
    Then the term is readable and the link remains independently available

  # S3
  Scenario: An empty result is announced when its message mounts
    Given a reader has just filtered the project list
    When the native empty result "No projects" mounts with announcements enabled
    Then the reader hears the heading and description without the action label

  # S4
  Scenario: An informative image hands enlargement to the app
    Given a native image named "Campus map" has an app enlargement action
    When the reader activates the image using its accessibility action
    Then the app receives the safe image source and a way to return screen-reader focus to its invoker

  # S5
  Scenario: A mounted list accepts a silent host selection update
    Given a native choices list has chosen "North"
    When the app replaces the selection with "South"
    Then only "South" is selected and no selection event fires

  # S6
  Scenario: Each enabled option is available in native reading order
    Given a choices list contains "North", disabled "Central" and "South"
    When the reader moves through the options with platform focus
    Then enabled options keep their reading order and focus alone leaves the selection unchanged

  # S7
  Scenario: The operating system can enlarge a note
    Given a warning note explains "Changes take effect tomorrow"
    When the reader sets system text to 200 percent
    Then the message remains complete and the decorative icon stays silent

  # S8
  Scenario: A QR alternative remains independently available
    Given a native pairing code is next to a share action supplied by the app
    When the reader reaches the code
    Then the code has a purpose name and the share action is independently available

  # S9
  Scenario: A native stat speaks a trend as words
    Given a native latency stat reads "12 ms" and is down "3 ms" from last week
    When the reader reaches the metric
    Then one accessible summary includes "down 3 ms" and the comparison period

  # S10
  Scenario: A trailing button takes its name from its own plain caption
    Given a Remove button at the end of the North row contains a separate Preview control
    And another trailing action is hidden
    When assistive technology reads the trailing button
    Then the trailing button is named Remove

  # S11
  Scenario: Accessibility-hidden trailing action stays touchable
    Given a linked list row with a visible trailing Remove action hidden from assistive technology
    When the reader taps Remove
    Then Remove activates once and the row destination stays closed

  # S12
  Scenario: Linked rows route taps according to the touched region
    Given a linked row with a passive badge and enabled, disabled and composed disabled trailing actions
    When the reader taps one of those regions or the row body
    Then tapping the row body opens its destination
    And tapping the trailing region never opens the destination
    And only an enabled trailing action activates when tapped

  # S13
  Scenario: A wrapped trailing caption uses its supplied action name
    Given a trailing button with a wrapped caption and a label of "Remove region"
    When assistive technology reaches the button
    Then it is named "Remove region"

  # S14
  Scenario: A linked caption belongs to one accessibility element
    Given a linked North row with a caption in a passive native view and a separate Remove action
    When assistive technology traverses the row
    Then North is exposed once as a link and Remove is a separate action
    And secondary text beside an independent action is read only in its own position

  # S15
  Scenario: Disabling a linked-row action preserves its caption state
    Given a trailing Draft action with an edited caption
    When the app disables and re-enables the action
    Then the edited caption remains throughout
    And tapping the disabled action neither activates it nor opens the row

  # S16
  Scenario: A linked row keeps its focus target while its caption or accessories change
    Given a focused North link in a list row
    When the app changes the caption wrapper or adds or removes a leading, trailing or secondary action
    Then focus stays on the same North link
    And the edited primary caption and the independent actions remain available
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S4, S5, S8, S11, S12, S15 | |
| Keyboard path | S6 | |
| Assistive-tech outcome | S1, S2, S3, S6, S9, S10, S13, S14, S16 | |
| Form participation | | The host owns forms and selected application values. |
| Theming | S7 | Native font scaling also applies to the inherited theming scenarios. |

## Constitution impact

Article XII covers generated contracts, native views and token groups.

## Derived from

- [009-ki-card](../009-ki-card/feature.feature)
- [189-ki-description-list](../189-ki-description-list/feature.feature)
- [087-ki-empty-state](../087-ki-empty-state/feature.feature)
- [076-ki-image](../076-ki-image/feature.feature)
- [016-ki-list](../016-ki-list/feature.feature)
- [107-interactive-list](../107-interactive-list/feature.feature)
- [073-ki-note](../073-ki-note/feature.feature)
- [026-ki-qr](../026-ki-qr/feature.feature)
- [088-ki-stat](../088-ki-stat/feature.feature)

## Native applicability

Visual parts derive from the counterpart of the same name. The empty-state tile derives from `ki-feature-icon` and the list uses the existing list-item choice tokens.

The card, image invoker and list option paint a custom outline when React Native
reports native focus. iOS Full Keyboard Access supplies its system indicator.
On default iOS Fabric, the UIKit keyboard focus engine can focus a View without
sending JavaScript a focus event. The React Native View bridge gates responder
focus events and links UIKit focus updates to them only on tvOS.

### ki-card

[009-ki-card](../009-ki-card/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Media, header, body and footer keep their reading order. A generated action name separates title paragraphs and keeps inline spans together. |
| S2 | Applies | Absent regions leave no gap. |
| S3 | Applies | Unknown treatments use the default card tokens. |
| S8 | Adapted | Nested native controls keep their own activation. |
| S4 | Adapted | Passive cards leave hardware focus to their content. |
| S5 | Adapted | The passive surface adds no grouped accessibility stop. |
| S6 | Applies | Theme tokens repaint the card. |
| S7 | Applies | Dark scheme repaints the card. |
| S9 | Adapted | The native card paints state changes immediately. |
| S10 | Adapted | An authored native link owns navigation through the host router. |
| S11 | Adapted | The platform keyboard activates the authored link. iOS Full Keyboard Access draws its own indicator. |
| S12 | Adapted | A named native link retains its role and state. |
| S13 | Adapted | The native theme paints the card and its native link. |
| S14 | Not applicable | Native React views mount without custom-element registration. |
| S15 | Adapted | An independent footer control keeps its own activation. A blocked footer control consumes the tap without activating the card. |
| S16 | Not applicable | Native Card uses the variant to select native styles directly, without reflecting a DOM attribute. |
| S17 | Not applicable | Native Card renders its token-painted surface and controls immediately, with no entry animation or opacity transition. |
| S18 | Not applicable | Native Card selects the default treatment from its props directly. Attribute absence is a web host contract. |

### ki-description

[189-ki-description-list](../189-ki-description-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Each term is paired with its value. |
| S2 | Adapted | A rich value exposes a separate native control. |
| S3 | Adapted | A text-only pair is read together. A rich value keeps its controls. |
| S4 | Applies | Native tokens supply term ink. |
| S5 | Not applicable | The list owns the layout and density. |
| S6 | Not applicable | The list owns child validation. |

### ki-description-list

[189-ki-description-list](../189-ki-description-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Direct rows preserve authored order. |
| S2 | Adapted | The list leaves rich controls independently focusable. |
| S3 | Adapted | Named records and term/value grouping use native accessibility. |
| S4 | Applies | Theme overrides repaint the term text. |
| S5 | Applies | Columns stack the term above its value. |
| S6 | Not applicable | Rejection and rollback belong to the guarded catalog renderer. |

### ki-empty-state

[087-ki-empty-state](../087-ki-empty-state/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | A heading, description and supplied action explain the first run. |
| S2 | Applies | Supplied media replaces the registered glyph. |
| S3 | Applies | Small presentation fits an embedded result. |
| S4 | Adapted | The platform focus engine reaches the authored action. |
| S5 | Adapted | Native polite announcements speak the message without actions. |
| S6 | Adapted | A passive native header exposes the heading without a document level. |
| S7 | Applies | Native theme controls typography and message width. |
| S8 | Adapted | The native increased-contrast theme supplies the palette. |
| S9 | Adapted | The native message has no entrance animation. |
| S10 | Applies | Actions follow native writing direction. |
| S11 | Adapted | Authored native controls supply touch targets. |
| S12 | Applies | Embedded content leaves the surrounding surface visible. |
| S13 | Applies | Card surface uses the themed fill. |
| S14 | Applies | Card surface uses the card inset. |
| S15 | Not applicable | Native EmptyState lays out translated content when it mounts, without a pre-registration HTML phase. |
| S16 | Applies | The description uses the active theme body weight. |

### ki-image

[076-ki-image](../076-ki-image/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | An explicit ratio reserves the frame. |
| S2 | Adapted | Caption content follows the native image. |
| S3 | Applies | One failure per request shows the fallback and calls onKiError. |
| S4 | Applies | Refused sources do not reach the native image. |
| S5 | Applies | A changed source starts a fresh attempt. |
| S6 | Adapted | A passive figure adds no hardware focus stop. The invoker paints focus on reported View events and participates in the iOS system focus path. |
| S7 | Adapted | Native image semantics expose the supplied description. |
| S8 | Applies | The fallback retains the description. |
| S9 | Adapted | A decorative visual hides its descendants. |
| S10 | Applies | Unnamed informative media uses the fallback. |
| S11 | Applies | The theme repaints the fallback. |
| S12 | Adapted | Increased contrast keeps the fallback recognizable. |
| S13 | Applies | A mounted image is requested immediately with native contain fitting. A native list can defer mounting until a measured row enters its viewport. |
| S14 | Not applicable | Catalog rendering belongs to a later lot. |

### ki-list

[016-ki-list](../016-ki-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Direct rows stay in source order. |
| S2 | Not applicable | The item owns slot layout. |
| S3 | Not applicable | The item owns slot layout. |
| S4 | Not applicable | The item owns size fallback. |
| S10 | Not applicable | The item owns wrapping. |
| S5 | Adapted | The list container stays out of hardware traversal. |
| S11 | Adapted | The authored native control keeps its own activation. |
| S6 | Adapted | A native list groups its rows in reading order. |
| S7 | Adapted | Generated list tokens provide spacing and divider width. A visible native divider uses the strong outline when the standard decorative color falls below 3:1. |
| S8 | Applies | Dark theme repaints the list. |
| S9 | Not applicable | The item owns inline layout. |
| S12 | Adapted | Changes render immediately. |
| S13 | Not applicable | The item owns trailing placement. |
| S14 | Applies | The native list reads the card fill and hairline from the theme. |

### ki-list 107-interactive-list

[107-interactive-list](../107-interactive-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The item owns navigation. |
| S2 | Applies | An activated single choice replaces the old one. Selection follows an explicit key or an inferred option value and label across insertion or reordering. |
| S3 | Not applicable | The item reports conflicts. |
| S4 | Applies | Disabled options cannot change the selection. |
| S5 | Adapted | Enabled options use platform Tab, D-pad, Full Keyboard Access and swipe order. |
| S6 | Adapted | Platform activation toggles an option. |
| S7 | Not applicable | JavaScript typeahead has no platform key stream. |
| S8 | Adapted | A passive list label names the group. Enabled rows expose radio or checkbox roles and checked state. Disabled rows remain readable outside interactive traversal. |
| S9 | Not applicable | The item owns settings content. |
| S10 | Applies | Multiple selected rows contribute repeated entries in reading order. |
| S11 | Applies | A required list with no selected enabled row blocks submission. |
| S12 | Applies | Reset restores the original authored selection. |
| S13 | Applies | The active theme paints selection. |
| S14 | Adapted | Increased contrast and focus use native tokens on reported focus. iOS Full Keyboard Access supplies a system indicator independently of Fabric. |
| S15 | Not applicable | The item owns the chevron. |
| S16 | Adapted | Changes render immediately. |
| S17 | Not applicable | The item owns touch size. |
| S18 | Applies | Gaps and insets separate selected rows. |
| S19 | Not applicable | The item owns authored destinations. |
| S20 | Not applicable | The item owns authored destinations. |
| S21 | Not applicable | The item owns authored destinations. |
| S22 | Not applicable | The item owns authored destinations. |
| S23 | Not applicable | The native options already own a single focus indicator and have no browser host outline. |
| S24 | Applies | Native marks take the control edge while off and ink once on. |

### ki-list-item

[016-ki-list](../016-ki-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The parent owns row order. |
| S2 | Applies | Start, primary, secondary and end keep their reading order. |
| S3 | Applies | Missing slots leave no space. |
| S4 | Applies | Unknown size uses medium. |
| S10 | Applies | Text wraps and grows vertically. |
| S5 | Adapted | A passive row leaves focus to the content. |
| S11 | Adapted | Platform activation reaches a slotted control once. |
| S6 | Adapted | Native rows expose their state within the list. |
| S7 | Applies | The theme paints the item. |
| S8 | Applies | Dark scheme paints the item. |
| S9 | Applies | Logical start/end placement follows direction. |
| S12 | Adapted | Changes render immediately. |
| S13 | Applies | End content aligns at the trailing edge. |
| S14 | Not applicable | The parent list paints the container. |

### ki-list-item 107-interactive-list

[107-interactive-list](../107-interactive-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The link routes through the provider or Linking. |
| S2 | Applies | The activated option replaces the prior choice. Explicit keys and inferred value and label preserve the selected row when an identifiable duplicate arrives. An omitted value still includes authored text hidden from assistive technology. The spoken name omits hidden text. |
| S3 | Adapted | A conflicting row warns in development. A generated destination and an authored control retain independent native activation. |
| S4 | Applies | Disabled options cannot activate. |
| S5 | Adapted | Each enabled option has a platform focus stop in source order. |
| S6 | Adapted | Platform activation toggles the focused option. |
| S7 | Not applicable | JavaScript typeahead has no platform key stream. |
| S8 | Adapted | Each enabled option exposes its name and checked state through a native radio or checkbox role. Disabled options remain readable outside interactive traversal. |
| S9 | Adapted | The trailing control uses its accessibilityLabel, then its label, then plain inline Text visible to assistive technology. A control with wrapped or custom content supplies a label when a nested action competes for its name. A single control keeps a name already supplied by its native caption. The row text is the default when these sources are empty. |
| S10 | Not applicable | A native item does not submit form data. |
| S11 | Not applicable | A native item does not provide validity. |
| S12 | Not applicable | A native item does not reset a form. |
| S13 | Applies | Native theme paints the selected row. |
| S14 | Adapted | Native increased contrast and focus tokens preserve state on reported focus. iOS Full Keyboard Access provides its own indicator when Fabric does not dispatch an event. |
| S15 | Applies | The chevron faces inline end. |
| S16 | Adapted | Native paint changes render immediately. |
| S17 | Applies | The accessible link host and selection target each meet the themed 44 dp floor, including dense rows with a separate trailing action. |
| S18 | Applies | The list leaves space around the selected row. |
| S19 | Adapted | An authored KiLink retains its route. |
| S20 | Adapted | The platform focuses and activates the authored KiLink. |
| S21 | Adapted | The authored KiLink retains its accessible name. |
| S22 | Adapted | Both use native theme tokens. |
| S23 | Not applicable | The native option already owns a single focus indicator and has no browser host outline. |
| S24 | Applies | Native marks take the control edge while off and ink once on. |

### ki-note

[073-ki-note](../073-ki-note/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Tone supplies decorative glyph geometry and a callout surface. |
| S2 | Applies | An authored decorative icon replaces the default. |
| S3 | Applies | Icon can be omitted. |
| S4 | Applies | Small notes use the compact typography. |
| S5 | Applies | Unknown values use defaults. |
| S6 | Adapted | The note adds no hardware stop. |
| S7 | Applies | Text carries the message without glyph semantics. |
| S8 | Applies | Native tokens repaint the note. |
| S9 | Applies | The glyph leads in RTL. |
| S10 | Adapted | Native high-contrast tokens preserve the message. |
| S11 | Applies | The callout stays still. |
| S12 | Applies | Touch input keeps a non-interactive callout compact. |
| S13 | Applies | The message uses the active theme body weight. |

### ki-qr

[026-ki-qr](../026-ki-qr/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | SVG geometry renders the locally encoded value. |
| S2 | Applies | Changing value rebuilds the code. |
| S3 | Applies | Empty value renders nothing. |
| S4 | Applies | An unsupported appearance prop preserves the default geometry and the code still decodes. |
| S5 | Adapted | The named graphic is passive on hardware traversal. |
| S6 | Applies | A supplied purpose names the image. |
| S7 | Applies | The encoded value gives the fallback name. |
| S8 | Applies | A second theme repaints the code. |
| S9 | Applies | Module and finder radius read theme values. |
| S10 | Applies | Dark scheme retains scanner contrast. |
| S11 | Applies | The SVG module order is unchanged in RTL. |
| S12 | Applies | Capacity overflow renders nothing. |

### ki-stat

[088-ki-stat](../088-ki-stat/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Explicit native lang or the system locale controls formatting. |
| S2 | Applies | Metric preference determines comparison tone. |
| S3 | Applies | Missing comparison leaves the reading. |
| S4 | Applies | Zero has neutral tone. |
| S5 | Adapted | The passive summary adds no hardware focus stop. |
| S6 | Applies | Spoken summary uses the trend words. |
| S7 | Applies | Authored chart can have an independent name. |
| S8 | Applies | Native tokens repaint the metric. |
| S9 | Adapted | Native increased contrast keeps the trend readable. |
| S10 | Applies | The trend stays still. |
| S11 | Applies | The glyph leads in RTL. |
| S12 | Applies | Static text remains readable on touch. |
| S13 | Applies | Written values show as written. |
| S14 | Applies | A written plus sign stays. |
| S15 | Applies | The comparison row sets its texts on one baseline. |

## F1 applicability to Display B

F1 adds menu and notification-center scenarios. Display B provides content views. The action-list name and the opening, reparenting, and filter focus outcomes belong to the owning overlays in the foundation wave plan.

| Source scenario | Display B applicability | Reason |
| --- | --- | --- |
| [081 S23](../081-ki-menu/feature.feature) | Not applicable | Names the opened `ki-menu` action list. `ki-list` has its own naming contract. |
| [128 S30](../128-ki-fab-menu/feature.feature) | Not applicable | Concerns initial expansion and page focus around a floating action menu. |
| [128 S31](../128-ki-fab-menu/feature.feature) | Not applicable | Concerns entry focus when the application opens a ready floating action menu. |
| [128 S32](../128-ki-fab-menu/feature.feature) | Not applicable | Concerns moving entry focus when the first floating-menu action becomes available. |
| [128 S33](../128-ki-fab-menu/feature.feature) | Not applicable | Concerns the order of floating-menu entry focus, the open event, and host focus changes. |
| [198 S10](../198-ki-notification-center/feature.feature) | Not applicable | Concerns initial visibility and page focus around a notification dialog. |
| [198 S11](../198-ki-notification-center/feature.feature) | Not applicable | Concerns entry focus when the application opens a loaded notification dialog. |
| [198 S12](../198-ki-notification-center/feature.feature) | Not applicable | Concerns reconnecting the notification dialog to a different trigger while opening. |
| [198 S13](../198-ki-notification-center/feature.feature) | Not applicable | Concerns keeping focus and selection on a notification filter during entry focus. |
