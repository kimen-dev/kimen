# Feature Specification: React Native AI leaf views

## Derived from

- [086-ki-copy-button](../086-ki-copy-button/feature.feature)
- [127-ki-code-block](../127-ki-code-block/feature.feature)
- [211-ki-context-meter](../211-ki-context-meter/feature.feature)
- [118-ki-reasoning](../118-ki-reasoning/feature.feature)
- [129-ki-tool-call](../129-ki-tool-call/feature.feature)
- [212-ki-plan](../212-ki-plan/feature.feature)
- [110-ki-sources](../110-ki-sources/feature.feature)
- [117-ki-suggestions](../117-ki-suggestions/feature.feature)
- [210-ki-checkpoint](../210-ki-checkpoint/feature.feature)

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S9 | |
| Keyboard path | | Reuses the web activation and traversal scenarios with the platform adaptations below. |
| Assistive-tech outcome | S3, S6, S7 | |
| Form participation | | These views do not collect form values. |
| Theming | | Reuses the web theming scenarios mapped below. |

## Gherkin

```gherkin
Feature: Native AI views use application-owned capabilities
  # S1
  Scenario: Copy through the application's clipboard writer
    Given a native copy control for "invite token" with an application-supplied clipboard writer
    When the reader activates Copy
    Then the writer receives "invite token"
    And successful completion reports the exact copied text

  # S2
  Scenario: Report a missing clipboard writer
    Given a native copy control without an application-supplied clipboard writer
    When the reader activates Copy
    Then the control reports the copy failure

  # S3
  Scenario: Inspect context usage inline
    Given a native context meter with Files and Free counts and a closed breakdown
    When the reader activates the usage summary
    Then the summary reports its expanded state
    And the breakdown appears immediately after the summary

  # S4
  Scenario: Confirm checkpoint restoration inline
    Given a native checkpoint c42 with its restore decision open
    When the reader activates the confirmation action
    Then the application receives one restore request for c42
    And the decision closes

  # S5
  Scenario: Activate a source with a relative destination
    Given a native source named "Study" with destination "/studies/42" and an application router
    When the reader activates the source
    Then the application router receives "/studies/42"

  # S6
  Scenario: Inspect additional plan step detail
    Given a native plan step named Read with supporting detail
    When the reader activates Read
    Then the summary reports its expanded state
    And the supporting detail appears after the summary

  # S7
  Scenario: A copy action with an empty caption keeps its default name
    Given a native copy control with a textless caption and a clipboard writer
    When the reader activates the default-named Copy action
    Then the writer receives the exact value once

  # S8
  Scenario: Closing a details window preserves the disclosure draft
    Given a native disclosure with a draft and an open details window
    When the reader closes the details window
    Then the details window is dismissed and the disclosure is collapsed
    And the draft is available when the disclosure is reopened

  # S9
  Scenario: An opened tool call frames each payload once
    Given a completed tool call whose input is a code block
    When the reader opens the call
    Then the code block sits in the body without a second frame
    And the status shows as a badge when the app supplies the badge group
```

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

Keyboard activation uses each platform’s focus engine. Disclosure views in
this lot render inline. Their summaries stay mounted while content opens or
closes. Screen-reader output, hardware focus and 200% layout need device
verification.

Collapsed bodies stay mounted and hidden, preserving their inline state.
A React Native modal window follows its owner's `visible` prop. A collapse
leaves an independently owned window open until its owner dismisses it. Supply
a Close action inside the window and handle Android Back through
`onRequestClose`. The app can use the same close handler to collapse the
disclosure and can gate window visibility on the disclosure's open state.
[React Native Modal API](https://reactnative.dev/docs/modal)

| Native S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S7 | Adapted | The window owner dismisses the modal through its Close action or Android Back. A host that owns both states can collapse the disclosure from that handler. The mounted body keeps its draft. |

### ki-copy-button

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Adapted | The host clipboard writer receives the exact value and the callback receives its detail. |
| S2 | Adapted | The application supplies the current field value through the value prop. |
| S3 | Adapted | The application supplies the exact source text through the value prop. |
| S4 | Adapted | A missing or rejecting host writer produces the failure feedback and callback. |
| S5 | Adapted | Platform focus traversal and activation replace DOM key dispatch. |
| S6 | Adapted | The fixed glyph box changes glyph while the control keeps its name. |
| S7 | Adapted | The shared timeout restores idle feedback. |
| S8 | Applies | Copy reports success separately from KiForm submission and contributes no form data. |
| S9 | Adapted | Native theme success ink colors the check glyph. |
| S10 | Not applicable | Native guarded catalog dispatch is future work. |
| S11 | Adapted | With native pointer delivery enabled, the copy controls and quaternary button match foreground, fill, border and shadow at rest and on hover. Material 3 copy actions stay flat on Android API 24–27. A stock host retains quaternary rest and press paint. |
| S12 | Applies | A registered resting glyph is replaced by the success check after a copy. |
| S13 | Applies | The callback receives the exact value. The control uses the explicit accessibilityLabel or label, accessible caption text, or the localized default name. |
| S14 | Adapted | A throwing or rejecting application callback reports failure. The browser clipboard is unavailable on native. |
| S15 | Adapted | The icon-only outline copy control paints the fill and border of the native outline button without the icon-button group. |

### ki-code-block

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | Named TypeScript source renders distinct syntax runs, gutter and selected lines. |
| S2 | Applies | The original text is readable without syntax colors or interpreted markup. |
| S3 | Adapted | The current source is passed to the host clipboard writer, preserving whitespace. |
| S4 | Applies | The line wraps within the code area. |
| S5 | Adapted | A native horizontal scroll view owns traversal and scrolling. It is the only hardware stop in the Android code area, with copying available through the separate Copy action. iOS lines remain selectable. Verify Android Tab and D-pad traversal on a device. |
| S6 | Adapted | Native focus and activation replace browser key dispatch. |
| S7 | Adapted | The code surface exposes the caption and highlight hint. The visible header caption and gutter are hidden from assistive technology. Verify one caption entry in TalkBack on a device. |
| S8 | Applies | Generated syntax inks and the highlight fill and marker accept theme overrides. |
| S9 | Applies | The selected line marker and focused viewport outline remain visible in increased contrast and reduced motion. |
| S10 | Applies | The header follows the interface direction and the code reads left to right. |
| S11 | Adapted | The native target is at least 44 dp. |
| S12 | Not applicable | Native guarded catalog dispatch is future work. |
| S13 | Applies | The shared tokenizer distinguishes English Gherkin syntax in nested native text. |
| S14 | Applies | The shared tokenizer colors Spanish Gherkin keywords while leaving conjunctions inside prose plain. |
| S15 | Applies | The code area exposes the unchanged source text. |
| S16 | Applies | Native Gherkin keywords use the configured keyword ink. |
| S17 | Adapted | Omitting the React override restores the generated default. |
| S18 | Applies | Hiding the header preserves syntax highlighting. |
| S19 | Adapted | The native scroll surface keeps the name and the copy action remains independently accessible. |
| S20 | Applies | The keyword weight token styles keywords while ordinary text inherits its weight. |
| S21 | Adapted | With native pointer delivery enabled, the code copy control and quaternary button match foreground, fill, border and shadow at rest and on hover. Material 3 copy actions stay flat on Android API 24–27. A stock host retains quaternary rest and press paint. |
| S22 | Applies | The generated `writeClipboard` prop receives the original source through the native copy control. |
| S23 | Adapted | A rejected application write announces the failure and calls `onKiCopyError` without a platform fallback. |
| S24 | Not applicable | Native code areas are not keyboard Tab stops; platform focus traversal follows the native scroll view. |

### ki-context-meter

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Adapted | The breakdown opens inline instead of in a popover. |
| S2 | Adapted | The same platform-focusable summary opens and closes inline content. |
| S3 | Adapted | React Native exposes the bounded usage with the progressbar role and accessibilityValue. |
| S4 | Applies | Almost full is visible. |
| S5 | Applies | The trigger uses the assigned foreground. |

### ki-reasoning

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | Its summary reads "Thinking…" and the step is hidden. |
| S2 | Applies | Both steps are visible in order and the summary reads "Thinking…". Keyed fragment children keep their own state when reordered. |
| S3 | Applies | The summary reads "Thought for 12 seconds" and the steps remain visible. |
| S4 | Applies | Its steps become visible. |
| S5 | Adapted | Platform activation toggles the stable summary and emits the open state. |
| S6 | Adapted | The foundation announcement API queues the status change while the body stays collapsed. |
| S7 | Applies | The summary uses the localized label with the elapsed seconds. |
| S8 | Applies | The summary and steps use the supplied colors. |
| S9 | Applies | "Thinking…" is readable and still. |
| S10 | Applies | Increased contrast preserves the summary ink and the open disclosure rule. |
| S11 | Applies | The step rule is at the right edge of the content. |
| S12 | Adapted | The summary target uses the native 44 dp token. |
| S13 | Adapted | Two native activations close the summary. Summary text is nonselectable. |
| S14 | Applies | The reasoning disclosure stays closed after the second activation. |

### ki-tool-call

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | The title, tool id, Done status and 1.2-second duration identify the call. |
| S2 | Applies | The call is expanded and its error message is visible. |
| S3 | Adapted | Failed remains visible and the inline body is hidden. An independent native window stays open until its owner dismisses it. |
| S4 | Adapted | The focusable summary expands and collapses the mounted body. The modal owner closes an independent window using its Close action or Android Back. Drafts survive collapse. One-shot payloads survive disclosure changes and retries after initial suspension. |
| S5 | Applies | Assistive technology can read "run_tests", "Running" and the expanded state. |
| S6 | Adapted | The host callback carries one status transition for the application log. |
| S7 | Adapted | The host supplies the retry action directly. The caller still owns status. |
| S8 | Applies | The disclosure and its code payload use the assigned backgrounds. |
| S9 | Applies | The running label and focus outline remain visible in increased contrast. |
| S10 | Applies | The Running text is visible and the activity indicator is static. |
| S11 | Applies | The tool identity and status follow the interface reading order. |
| S12 | Adapted | The summary target uses the native 44 dp token. |
| S13 | Applies | The summary shows Needs approval and omits the duration. |
| S14 | Applies | The call opens and reveals the error message. |
| S15 | Adapted | Two native activations close the disclosure with nonselectable summary text. |
| S16 | Adapted | `onKiToolToggle` receives the open state directly after native activation. |
| S17 | Applies | Initialization, host changes to open and automatic failure expansion are silent. |
| S18 | Applies | The passive row remains readable, with an actionable native summary only while eligible content is present. |
| S19 | Applies | A failed passive call discloses its error message. |
| S20 | Applies | A failed passive call discloses the native Retry button even without a payload. |
| S21 | Not applicable | The native row wraps whole items with flex wrapping, so a short status moves as one line instead of splitting. A web grid resolves its status column against a content-sized row. |
| S22 | Not applicable | Native Retry is a quaternary button, a text action without a container. |

### ki-plan

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | The steps appear in order and progress reports one of two. |
| S2 | Applies | Android Enter and Space activate the approval through the native click path. RN 0.88 hosts with key-event delivery also show pressed paint between key down and key up. On iOS Full Keyboard Access owns activation. On Android API 24–27, Material 3 uses token-derived elevation for resting and pressed paint. |
| S3 | Adapted | The foundation announcement API reports each new running summary. |
| S4 | Applies | Both outcomes are available as text. |
| S5 | Applies | The enclosure uses the assigned background. |

### ki-plan-step

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Adapted | A step contributes its title and position to the native plan. |
| S2 | Not applicable | Approval is owned by the plan. |
| S3 | Not applicable | The plan announces running-step changes. |
| S4 | Applies | Both outcomes are available as text. |
| S5 | Not applicable | The enclosure is owned by the plan. |

### ki-sources

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Not applicable | Citation markers and citation-driven ordering belong to phase B. |
| S2 | Applies | Both links show their canonical hostnames and any supplied snippets. The displayed hostname and the dispatched absolute URL come from the same parse. |
| S3 | Adapted | With native pointer delivery enabled, a citation previews the source title and domain on hover without focus transfer or a modal. Activation opens citation details on a stock host. |
| S4 | Adapted | The list omits disallowed destinations, including invalid international hostnames, from both the links and the count. It also omits network-path references such as `//protocol.relative.invalid` because native has no document base (spec 277). |
| S5 | Not applicable | Streamed citation numbering belongs to phase B. |
| S6 | Not applicable | Citation numbering belongs to phase B. |
| S15 | Not applicable | Guarded native citation resolution is future catalog work. |
| S16 | Adapted | React open prop updates replace boolean HTML attribute reflection. |
| S7 | Not applicable | Citation previews belong to phase B. |
| S8 | Not applicable | Citation handoff belongs to phase B. |
| S9 | Adapted | The disclosure exposes its state and lists individually named native links. |
| S10 | Not applicable | Citation token coverage belongs to phase B. |
| S11 | Applies | The number sits to the right of the source title. |
| S12 | Applies | Increased contrast preserves the citation underline and the visible border of the expanded source card. |
| S13 | Not applicable | Citation previews belong to phase B. |
| S14 | Adapted | The summary and links use 44 dp native targets. Citation activation belongs to phase B. |
| S17 | Adapted | Two native activations leave the summary closed with nonselectable text. |
| S18 | Applies | It shows the count in a small rounded control with a hairline border. |
| S19 | Adapted | The summary shows its hover layer when the host enables pointer delivery. It dips on press when movement is allowed. |
| S20 | Adapted | Native activation rotates the chevron immediately with reduced motion. |
| S21 | Adapted | Material 3 uses its own native summary tokens and chevron. |
| S22 | Adapted | Destination and name are passed through href and sourceTitle. |
| S23 | Adapted | Each native source link is independently focusable once. Citation handoff belongs to phase B. |
| S24 | Adapted | The list exposes each source link by its supplied name. |
| S25 | Adapted | One native card treatment applies to links in both themes. |
| S26 | Not applicable | Native rendering requires JavaScript. |
| S27 | Applies | The source list stays closed after the second activation. |

### ki-source

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S2 | Applies | One parse supplies the canonical hostname displayed on the card and the serialized absolute URL sent to Linking. The hostname excludes user information and ports. |
| S3 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S4 | Adapted | Disallowed destinations produce no source card or link. HTTP(S) hosts follow WHATWG URL, with Unicode 17 for non-ASCII domains. A network-path reference such as `//protocol.relative.invalid` has no native document base and produces no card (spec 277). |
| S5 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S6 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S15 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S16 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S7 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S8 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S9 | Adapted | The source exposes a named native link. |
| S10 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S11 | Applies | The number sits to the right of the source title. |
| S12 | Applies | The source card border remains visible in increased contrast. |
| S13 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S14 | Adapted | A native source link has a 44 dp target. |
| S17 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S18 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S19 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S20 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S21 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |
| S22 | Adapted | Absolute HTTP(S) links use the foundation dispatch with a serialized destination. Extra authority slashes and backslashes in the authority or path follow special-scheme rules. Native parses scheme-prefixed URLs without a document base and treats a colon in the first segment as requiring a valid HTTP(S) scheme. Relative references go to the host router. |
| S23 | Adapted | The source is one focusable link. Citation handoff belongs to phase B. |
| S24 | Adapted | The link draws its name from sourceTitle or text children. |
| S25 | Adapted | Generated native source tokens style each link in either theme. |
| S26 | Not applicable | Native rendering requires JavaScript. |
| S27 | Not applicable | This scenario belongs to the source-list disclosure or phase B citations. |

### ki-suggestions

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | One selection reports "Which ones recur?" to the application. |
| S2 | Applies | The composer contains "Draft release notes" and receives focus. |
| S3 | Adapted | Platform traversal follows each item in reading order. Activation alone changes the composer. |
| S4 | Adapted | A named heading introduces the list. Each item retains its own focusable button and hint. |
| S5 | Applies | A suggestion in send mode reports selection without submitting the form or changing its entries. |
| S6 | Not applicable | Item paint is covered by ki-suggestion. |
| S7 | Not applicable | Item focus paint is covered by ki-suggestion. |
| S8 | Not applicable | Reduced motion paint is covered by ki-suggestion. |
| S9 | Applies | The first suggestion appears at the inline start. |
| S10 | Adapted | Individual items expose 44 dp targets. |
| S11 | Applies | One selection reports "Review the changes". |
| S12 | Adapted | A synchronous false from onKiSelect cancels the composer write and focus. |
| S13 | Not applicable | Item paint is covered by ki-suggestion. |
| S14 | Adapted | Group variants propagate to the native items. |
| S15 | Not applicable | Item paint is covered by ki-suggestion. |
| S16 | Adapted | With native pointer delivery enabled, hovered onmars chips use the secondary button hover fill and layer. |

### ki-suggestion

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | One selection reports "Which ones recur?" to the application. |
| S2 | Applies | The composer contains "Draft release notes" and receives focus. |
| S3 | Adapted | Each named button is separately focusable in platform reading order; activation dispatches selection. |
| S4 | Adapted | The button exposes its normalized title and description as an accessibility hint. |
| S5 | Applies | Choosing the suggestion in send mode keeps the draft as the only form value. |
| S6 | Applies | The card uses the custom colour. |
| S7 | Applies | Increased contrast preserves the card edge and keyboard focus indicator. |
| S8 | Applies | The button uses no animation or transition. |
| S9 | Applies | The first suggestion appears at the inline start. |
| S10 | Adapted | The item is at least 44 dp in both directions. |
| S11 | Applies | One selection reports "Review the changes". |
| S12 | Adapted | A synchronous false from the group callback prevents composer changes. |
| S13 | Adapted | The card description uses its resting and pressed paint. Hosts that enable native pointer delivery also show the hover paint. |
| S14 | Applies | The chip uses small neutral secondary button styling. |
| S15 | Applies | The painted surface scales down to 98 percent. |
| S16 | Adapted | With native pointer delivery enabled, the onmars chip uses the secondary hover fill and layer. |

### ki-checkpoint

| S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | The name and time are visible between the messages. |
| S2 | Adapted | Enter and Space on Android activate Restore and the inline confirmation through the native click path, confirming once with the checkpoint ID. RN 0.88 hosts with key-event delivery also show pressed paint. iOS Full Keyboard Access owns activation. On Android API 24–27, Material 3 uses token-derived elevation. |
| S3 | Adapted | Cancel closes the inline decision without requesting restoration. The Restore trigger stays mounted in reading order. |
| S4 | Adapted | React Native exposes a named text element for the timeline separator and keeps Restore separately accessible. |
| S5 | Applies | The label uses the assigned foreground. |
