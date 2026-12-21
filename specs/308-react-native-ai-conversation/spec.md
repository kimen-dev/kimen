# Native conversation composites

## Derived from

The conversation and message reuse [115-ki-conversation](../115-ki-conversation/feature.feature). Reply toolbars reuse [131-message-actions](../131-message-actions/feature.feature). History uses the native menu for row actions and reuses [209-ki-conversation-list](../209-ki-conversation-list/feature.feature). The composer follows the native form field and reuses [116-ki-prompt-input](../116-ki-prompt-input/feature.feature).

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S3, S4 | |
| Keyboard path | | The reused behavior contracts cover native activation and platform traversal. Hardware traversal is verified on device. |
| Assistive-tech outcome | S1, S2, S5, S6 | |
| Form participation | | The composer matrix traces text collection and reset through KiForm. |
| Theming | | The reused behavior contracts cover theme overrides. |

## Gherkin

```gherkin
Feature: Native conversation and composition
  Readers and writers use a native transcript and composer with platform accessibility.

  # S1
  Scenario: A newly added message is announced without moving focus
    Given a person editing a draft outside a transcript
    When an assistant message arrives
    Then the reader receives a polite message announcement
    And focus stays on the draft

  # S2
  Scenario: Accessibility activation opens the requested conversation once
    Given a history containing a conversation named Release notes
    When the reader opens Release notes using assistive technology
    Then the host receives one request identifying Release notes

  # S3
  Scenario: An earlier reply offers a discovery action on touch
    Given a transcript has two assistant replies with named toolbars
    When the reader activates the earlier reply's action disclosure
    Then the earlier reply's toolbar actions become available

  # S4
  Scenario: The host picker supplies attachment byte sizes
    Given a composer accepts CSV files up to 10 bytes
    When the host picker returns a 10-byte file and an 11-byte file
    Then only the 10-byte file is available to send
    And the composer reports that the 11-byte file exceeds the limit

  # S5
  Scenario: Reply completion announces localized Markdown task states
    Given the host supplies localized labels for checked and unchecked Markdown tasks in a streaming reply
    When the assistant reply completes
    Then one announcement reads both tasks with their localized checked and unchecked labels

  # S6
  Scenario: A composed reply announces its host-supplied message
    Given the host supplies an announcement for a streaming composed reply
    When the assistant reply completes
    Then the reader receives the supplied announcement once
```

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-conversation

[Web contract](../115-ki-conversation/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The list preserves chronological order and each message lays out its role. |
| S2 | Not applicable | The message owns its avatar, content and action slots. |
| S3 | Applies | Content and viewport size changes follow the end while following is enabled. |
| S4 | Applies | A growing row is followed while the reader is at the end. |
| S5 | Applies | Scrolled-back readers keep their offset and can jump to the end. |
| S6 | Applies | Turning following off preserves the offset and removes the jump control. |
| S7 | Applies | Returning to the end resumes following. |
| S8 | Adapted | When the jump reaches the latest reply, request screen-reader focus on the transcript. Stock React Native owns keyboard focus for generic views. |
| S9 | Adapted | The named transcript scrollport carries the log role and contains independently traversable messages. Native accessibility does not expose the web log and article roles. On iOS a separate text entry preserves the name outside the ungrouped scrollport. Completed updates are announced politely, and the composer is a sibling. |
| S10 | Adapted | The transcript announces the declared reply source when completion is committed, including for offscreen replies. The host can supply the complete announcement or localize the generic reply notice. |
| S11 | Not applicable | The message owns bubble tokens. |
| S12 | Not applicable | The message owns logical avatar and bubble placement. |
| S13 | Not applicable | The message owns caret presentation. |
| S14 | Not applicable | The message owns increased-contrast bubble and caret paint. |
| S15 | Adapted | The native jump action itself is at least 44 dp on each axis. |
| S16 | Applies | The down-arrow action overlays the bottom of the full-height list. |
| S17 | Adapted | Native scrolling animates until arrival without transferring hardware focus. |
| S18 | Adapted | Reduced motion jumps immediately and requests screen-reader focus on the transcript. Stock React Native owns keyboard focus for generic views. |
| S19 | Adapted | Native jump offset and shadow tokens set the floating placement. |
| S20 | Not applicable | Message content is composed by the host. |
| S21 | Not applicable | The message owns its event alignment. |
| S22 | Not applicable | The message owns its event alignment. |

### ki-conversation-list

[Web contract](../209-ki-conversation-list/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Shared date grouping displays pinned and current conversations in their respective groups. |
| S2 | Applies | Native text editing filters the shared history by title. |
| S3 | Adapted | The platform traverses individually exposed rows and activates the focused row. |
| S4 | Adapted | The current row exposes selected state and a localized current-location name. Options is a separate control. |
| S5 | Adapted | The native rename editor commits using its keyboard action or the named confirmation control. |
| S6 | Adapted | The native confirmation sheet dispatches deletion once after approval. Android Back or Escape, or iOS Cancel or Accessibility Escape, dismisses. Screen-reader focus returns to a surviving control. |
| S7 | Adapted | The generated history surface token paints the enclosure. |
| S8 | Adapted | A typed destination gives the current Pressable a link role when the provider router handles the relative path or Linking opens HTTP(S). Relative rows without a router keep the open button and request. |
| S9 | Adapted | Plain metadata uses the supporting typography and is included in the accessible row name, which remains available when VoiceOver hints are off. |
| S10 | Not applicable | Native rows change role on the same focus target. This scenario covers replacement of the web control. |

### ki-message

[Web contract](../115-ki-conversation/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The user bubble trails, events center and assistant replies lead with their avatar. |
| S2 | Adapted | The avatar, literal text or explicitly composed native content and actions follow reading order. |
| S3 | Not applicable | The transcript owns follow behavior. |
| S4 | Not applicable | The transcript owns follow behavior. |
| S5 | Not applicable | The transcript owns scrollback. |
| S6 | Not applicable | The transcript owns disabled following. |
| S7 | Not applicable | The transcript owns scrollback. |
| S8 | Not applicable | The transcript owns the jump action and its focus. |
| S9 | Adapted | Each message exposes a passive author name and separates body and controls for traversal. |
| S10 | Adapted | The caret disappears when streaming completes. The transcript announces declared text or direct Markdown source and keeps the current focus. Supply an announcement for custom content. Direct Markdown tasks use their localized state labels. |
| S11 | Applies | The user bubble paints its raised fill and linear gradient from the conversation tokens. |
| S12 | Applies | The layout follows the logical reading direction. |
| S13 | Adapted | The caret is static in native. |
| S14 | Adapted | Increased contrast preserves the bubble edge and caret. |
| S15 | Not applicable | The transcript owns the jump target. |
| S16 | Not applicable | The transcript owns the floating jump action. |
| S17 | Not applicable | The transcript owns animated scrolling. |
| S18 | Not applicable | The transcript owns reduced-motion scrolling. |
| S19 | Not applicable | The transcript owns jump tokens. |
| S20 | Adapted | As on the web, the host explicitly composes a Markdown child to supply the heading and approved link action. Ordinary slot text stays literal. |
| S21 | Adapted | The generated event alignment token places the event row at the leading edge and the text alignment token aligns wrapped text. The rule with no share takes no space. |
| S22 | Adapted | The generated event alignment token places the event row at the trailing edge and the text alignment token aligns wrapped text. The rule with no share takes no space. |

### ki-message actions

[Web contract](../131-message-actions/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The latest assistant reply shows its toolbar even when followed by a user message. |
| S2 | Adapted | With native pointer delivery enabled, hovering an earlier reply reveals its authored toolbar. A named disclosure also supports touch and assistive technology. The named disclosure reveals the toolbar on touch and through assistive technology on a stock host. |
| S3 | Applies | Regenerate requests a reply once. |
| S4 | Applies | Branch activation requests an index and waits for the host to display it. |
| S5 | Applies | The outer branch controls expose disabled state and suppress requests. |
| S6 | Applies | A custom action outside a named toolbar remains visible. |
| S7 | Adapted | Platform traversal exposes each enabled control in reading order once the earlier toolbar is opened. |
| S8 | Adapted | Platform traversal moves through individual actions and then the branch controls. Selection requires activation. |
| S9 | Applies | The selected rating is exposed and changes with the feedback request. |
| S10 | Adapted | The updated branch status is announced. At the end, Next is disabled and remains discoverable by the screen reader. |
| S11 | Applies | Previous is first and Next is last in logical reading order. |

### ki-prompt-input

[Web contract](../116-ki-prompt-input/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Send reports the original text, host file metadata and mention tokens, clears the uncontrolled draft and returns focus to the native editor. |
| S2 | Adapted | Native content-size events grow the editor to the configured height limit. |
| S3 | Applies | Host picker, drop and paste descriptors pass through the same composer validation and appear in one attachment list. |
| S4 | Adapted | Each rejected descriptor produces the matching type, count or size message beside the draft. |
| S5 | Applies | Stop reports the request and preserves the draft. |
| S6 | Adapted | Submitted state prevents both the editor action and Send from sending again. |
| S7 | Adapted | An empty accept list hides the attachment controls and list. |
| S8 | Adapted | The native editor submit action sends the draft in enter mode. Hardware modifier chords are subject to platform text entry. |
| S9 | Adapted | The editor permits native newlines in modifier mode. |
| S10 | Not applicable | React Native TextInput does not expose hardware modifier chords. The named Send action remains available. |
| S11 | Adapted | Platform activation removes the attachment and returns focus to the editor. |
| S12 | Adapted | The field, attachments, remove and stop controls have names. Writing appears as status and is announced politely. |
| S13 | Adapted | KiForm receives the plain text draft under its declared name. |
| S14 | Adapted | KiForm resets uncontrolled text and clears pending attachments. A controlled value stays host-owned. |
| S15 | Applies | Disabling its KiFormFieldset prevents editing and sending and excludes the draft from submission. |
| S16 | Adapted | The generated surface token paints the composer. |
| S17 | Applies | Attach and send align to logical start and end. |
| S18 | Adapted | The native attachment and send actions meet the touch-target token. |
| S19 | Adapted | Increased contrast keeps the editor enclosure focus ring discernible. |
| S20 | Applies | Stop and writing status appear without animation. |
| S21 | Adapted | Native editor focus paints the composer ring. |
| S22 | Adapted | The composer fills available row width and retains its content height in a bounded column. Draft growth preserves the allocated width. |
| S23 | Adapted | **Device check.** At 200% text in onmars and Material 3, the initial wrapping draft and streaming placeholder remain fully visible below the themed maximum. Longer drafts scroll only after reaching it. |
| S24 | Adapted | Native attachment, send and stop controls paint their own focus rings. |
| S25 | Adapted | The onmars composer uses the shared large corner and minimum control height tokens. |
| S26 | Adapted | Typing the trigger emits the shared request and exposes the results as separately accessible options. |
| S27 | Adapted | The platform traverses suggestions and inserts the activated option. |
| S28 | Adapted | An edit that removes part of a mention removes the entire token. |
| S29 | Applies | Sending reports the text and structured mention identity. |
| S30 | Applies | Android Back, VoiceOver escape and the named close action dismiss results, preserve the draft and return editor focus. |
| S31 | Adapted | KiForm submits plain text for the mention draft. |
| S32 | Adapted | The `top` node renders first inside the enclosure, before the attachment list and the editor, and is hidden from assistive technology and touch while disabled. |
| S33 | Adapted | The app owns drops and pastes, so files reach the list through `addAttachments`. The top content neither intercepts nor changes that path. |
| S34 | Adapted | In the bar layout, submitted and streaming hide the editor, attachment list, Attach files and tools without discarding them, and leave the status and Stop. The draft and files return when the response ends. |
| S35 | Adapted | When the editor held focus as it hides, screen-reader focus moves to Stop. |
| S36 | Adapted | When Stop held focus as the response ends, the editor takes focus again with its draft and screen-reader focus follows. |
| S37 | Applies | Without the bar layout the editor stays and the writing status shows while streaming. |
| S38 | Adapted | The bar keeps one message from submission through streaming, so the platform announcement is spoken once. |
| S39 | Adapted | Platform activation of Stop emits the stop request and preserves the draft. |
