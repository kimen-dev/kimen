# Native AI and content composites

## Derived from

The AI mark derives from the extra-small button with the native Popover for details.
Citation derives from the numbered Sources marker and the Popover panel.
File card derives from Card, IconButton and Progress. Markdown uses Link, CodeBlock,
Note and Divider. Transcript derives from the selected ListItem, Input and CopyButton.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S6 | Web contracts cover provenance, reference, attachment and reading behavior. |
| Keyboard path | S2 | Native traversal and iOS Full Keyboard Access are verified on device. |
| Assistive-tech outcome | S1, S3, S5 | |
| Form participation | | The components do not own form values. |
| Theming | | The web matrices trace token and preference behavior. |

## Gherkin

```gherkin
Feature: Native AI and content composites
  Readers inspect provenance and references, act on files, read answers and follow recordings.

  # S1
  Scenario: Accessibility Escape dismisses AI provenance
    Given the explanation for a suggested subject is open
    When the reader uses Accessibility Escape
    Then the explanation closes without requesting a revert

  # S2
  Scenario: Android Back dismisses a reference panel
    Given the panel for the Methods citation is open
    When the reader presses Android Back
    Then the panel closes without opening the study destination

  # S3
  Scenario: Assistive technology requests one attachment action
    Given an attachment named q3-runs.csv with a download action
    When the reader downloads it using assistive technology
    Then the application receives one download request for q3-runs.csv

  # S4
  Scenario: A Markdown snippet uses the application's clipboard
    Given an answer contains a TypeScript sample and the application provides clipboard access
    When the reader copies the sample
    Then the application receives the sample's plain code once

  # S5
  Scenario: A new current cue is announced while reading
    Given Ana's cue is current in a transcript with a later cue from Leo
    When the application's playback position enters Leo's cue
    Then assistive technology announces Leo's cue once
    And focus stays where the reader left it

  # S6
  Scenario: Read a streamed answer while code and callout controls are loading
    Given a streamed answer contains a code sample and a callout
    When more text arrives while their enhanced views are loading
    Then the latest code sample and callout text are visible
    And Copy is available once the code controls are ready
```

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-ai-label

[Web contract](../089-ki-ai-label/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | A static mark exposes its text and has no action. |
| S2 | Applies | Activation opens a named explanation with supplied provenance. |
| S3 | Applies | Revert asks the host once and closes the explanation. |
| S4 | Adapted | Platform activation opens the modal. Android Back or Escape, and iOS Close, outside press or Accessibility Escape dismiss it. The overlay restores screen-reader focus. Hardware focus belongs to the platform. |
| S5 | Adapted | The platform traverses the open modal in reading order. Dismissal returns to the surrounding controls. |
| S6 | Adapted | The stock button exposes “AI-generated: about this content” and the platform’s disclosure semantics. An authored trigger name takes precedence. An authored mark supplies its own name when the trigger name is omitted. The generated default covers a mark with no readable text. |
| S7 | Adapted | The host includes the provenance in the field hint and can place the mark beside the field. |
| S8 | Not applicable | The mark declares no native form value. The web submission scenario belongs to the field. |
| S9 | Adapted | The generated component theme controls the fill and ink. |
| S10 | Applies | Direction puts the decorative glyph at logical start. |
| S11 | Adapted | Native increased contrast supplies the visible mark and explanation. |
| S12 | Applies | The existing overlay respects reduced motion. |
| S13 | Adapted | The actionable surface provides a 44 dp target independently of the painted mark. |
| S14 | Applies | The painted small mark uses the extra-small dimensions and radius. |
| S15 | Adapted | With native pointer delivery enabled, an interactive disclosure uses the secondary hover layer. |
| S16 | Adapted | Motion preference controls the dip while the pressed fill remains visible. |

### ki-citation

[Web contract](../110-ki-sources/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Pass the ordered references and declared sources from the same answer. The shared model numbers repeated references consistently. |
| S2 | Not applicable | The source-count disclosure is KiSources behavior. |
| S3 | Adapted | With native pointer delivery enabled, the reference previews its title and domain on hover without focus transfer or a modal. Activation opens citation details on a stock host. |
| S4 | Adapted | Missing references and rejected URLs create no action. |
| S5 | Adapted | New reference order updates existing markers on the same mounted answer. |
| S6 | Adapted | Each citation reads only the source set and reference order supplied by its answer. |
| S7 | Adapted | Platform focus reaches the marker. Activate to preview, then dismiss via Android Back or Escape, or iOS Close, outside press or Accessibility Escape. Screen-reader focus returns to the marker. |
| S8 | Adapted | Platform activation opens a native panel with a named reference action instead of opening a separate list. |
| S9 | Adapted | The named marker is a button with iOS expanded state or a labeled Android disclosure action. A destination in the panel is a named link. |
| S10 | Adapted | The generated citation surface token paints the marker. |
| S11 | Applies | The number starts the native citation trigger in either direction. |
| S12 | Adapted | Native increased contrast paints the named marker and panel. |
| S13 | Adapted | Reduced motion removes animation when activation opens the preview. |
| S14 | Adapted | Tap opens the panel directly. Its marker and link have touch-sized targets. |
| S15 | Adapted | Separate host-provided source sets isolate resolution. The guarded renderer belongs to the native GenUI lot. |
| S16 | Not applicable | HTML attribute coercion on KiSources is web-only. |
| S17 | Not applicable | Double-click behavior belongs to the KiSources summary. |
| S18 | Not applicable | Source summary styling belongs to KiSources. |
| S19 | Not applicable | Source summary pointer styling belongs to KiSources. |
| S20 | Not applicable | Source summary keyboard behavior belongs to KiSources. |
| S21 | Not applicable | Source summary theming belongs to KiSources. |
| S22 | Not applicable | Authored source-card anchors belong to KiSource. |
| S23 | Not applicable | Authored source-card anchor traversal belongs to KiSource. |
| S24 | Not applicable | Authored source-card anchor semantics belong to KiSource. |
| S25 | Not applicable | Authored source-card anchor theming belongs to KiSource. |
| S26 | Not applicable | Pre-registration HTML links are web-only. |
| S27 | Not applicable | Double activation of the source-list summary belongs to KiSources. |

### ki-file-card

[Web contract](../213-ki-file-card/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The file name, type and localized size are visible. |
| S2 | Adapted | Platform activation of the named remove action reports the file identity once. |
| S3 | Adapted | Native progress exposes its name and value and the status is announced politely. |
| S4 | Adapted | The supplied upload error remains visible and is announced politely. |
| S5 | Adapted | The generated enclosure token controls the native surface. |
| S6 | Adapted | React Native FileReader reads the host Blob into an image source for the native Image. |
| S7 | Adapted | A failed read or image decode leaves the native file-type glyph visible. |

### ki-markdown

[Web contract](../130-ki-markdown/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Defined source replaces slot text and exposes a native heading. Heading offset selects the heading typography. |
| S2 | Applies | Literal HTML and disallowed destinations remain text. Relative links request host routing. |
| S3 | Adapted | The host supplies the origin scope. Only allowed absolute URLs become links or images when scoped. |
| S4 | Applies | Streamed code and table rows update while established block instances stay mounted. |
| S5 | Not applicable | A2UI Markdown mapping belongs to the native GenUI lot. |
| S6 | Applies | Enabled allowed images expose alt text. Rejected images expose plain alt text. |
| S7 | Adapted | Platform focus and accessibility traversal follow the exposed link and code controls. Inline links flow beside native text runs and paint a visible focus ring on their own pressable surface. |
| S8 | Adapted | Native heading, list, checkbox, table, row and cell semantics expose structure. iOS and Android use the native heading role for column headers, whose names include image alt text. A readable cell or its focusable link includes the column name in its accessible name. A linked heading exposes a native heading separately from its focusable links. Heading level is visual and links use host or system routing. |
| S9 | Adapted | Generated inline-code fill paints the native text run. |
| S10 | Adapted | Inline links and code use native focus tokens with visible rings in standard and increased contrast. Markdown has no animation. |
| S11 | Applies | The quote uses a logical start rule and indentation. |
| S12 | Adapted | The native copy control supplies a 44 dp target when the host provides clipboard access. |
| S13 | Applies | Emphasis and inline code preserve formatting. A native Note renders an alert. |
| S14 | Adapted | Task marks expose the task name and a read-only checked state. Native transcript announcements use `taskCheckedLabel` and `taskUncheckedLabel` for each task. The web uses the native HTML checkbox semantics. |
| S15 | Applies | Known alert markers route to the matching Note tone. An unknown marker stays in a quote. |
| S16 | Applies | The native Divider separates passages and an underlined title remains a heading. |
| S17 | Adapted | The generated block indent and a shared marker column align the list forms. |

### ki-transcript

[Web contract](../228-ki-transcript/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Host playback time selects a cue and leaves focus in place. |
| S2 | Adapted | Platform activation requests a seek from the host without changing the host-owned clock. |
| S3 | Adapted | A native list exposes the current cue and its named seek action in reading order. |
| S4 | Applies | Search matches words and speaker names. |
| S5 | Adapted | A host-provided WebVTT reader loads policy-approved resources and the shared parser exposes cue timing, speaker and plain caption text. |
| S6 | Adapted | The generated selected-row token paints the active cue. |
| S7 | Not applicable | Offline validation belongs to the native GenUI lot. Inline cues require no remote reader. |
