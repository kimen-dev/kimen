# Feature specification for ki-markdown

**Branch** `feat/370-ki-markdown`

**Source** Issue #370 and the Markdown design-system preview.

## Scenario family coverage

| Family | Scenarios | Notes |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S13, S15, S16 | Source precedence, Markdown structure, alerts, dividers, URL policy, streaming and A2UI |
| Keyboard path | S7 | Native Link and CodeBlock controls |
| Assistive-tech outcome | S8, S14, S16 | Native semantics, read-only task states, separators and delegated names |
| Form participation | N/A | Markdown renders readable content. Task indicators are disabled and supply no form value. |
| Theming | S9, S10, S11, S12, S14, S17 | Token overrides, system preferences, direction, touch density and list alignment |

## Interpretations

- **Source and headings** (agent's choice, pending founder confirmation). A supplied `src-text` wins even when empty. Otherwise the element reads its direct light-DOM text nodes, updating when they change. Heading levels saturate at six. An invalid offset falls back to two.
- **Rendering** (agent's choice, pending founder confirmation). Use a dependency-free tokenizer and Stencil VNodes for headings, paragraphs, emphasis, strong, strikethrough, code spans and fences, inline and reference links and images, lists and tasks, quotes and notes, tables and hard breaks. Decode numeric character references and a small set of named references in prose and destinations. Keep unfamiliar names and raw HTML literal. Native tables support keyboard scrolling and align with the reading direction. Hosts that use direct imports or individual framework wrappers register Link, CodeBlock and Note alongside Markdown. The full loader registers those elements together.
- **Destinations** (agent's choice, pending founder confirmation). Cross-origin HTTP(S) links use Link's external mode. Rejected links and unrendered images retain their label or alternative text. Images send no referrer. A guarded renderer's origin allowlist also applies to URLs inside Markdown, including live and streamed catalog surfaces.
- **Streaming** (agent's choice, pending founder confirmation). Render an open fence as CodeBlock while it grows. Confirm an end-of-source table delimiter before presenting a table. Preserve an existing table as its last row grows. The element does not apply a live region to the answer.
- **A2UI routing** (agent's choice, pending founder confirmation). Route content Text in both dialects through Markdown. Text flattened into a control label stays literal. Keep the adapter's raw HTML prohibition.
- **Contrast** (agent's choice, pending founder confirmation). Keep prose backgrounds transparent. Use supporting ink for quotes and table headers so both themes reach the contrast-more target.
- **API declaration** (agent's choice, pending founder confirmation). Use a major declaration for the regenerated loader type namespaces, following the stacked CodeBlock change.
- **Guardrail review**. The founder confirms S2, S3 and S6 in review. The component renders those cases through the existing URL rules and does not expose a surface action.

## Amendment (2026-11-29, Lot W10)

- Use the Checkbox rest-state tokens for read-only task markers, with the Checkbox control's unchecked gradient and resting shadow, so a task box matches a Kimen Checkbox in the same state. Task and ordinary lists share a logical marker column and list indent.
- Map NOTE, TIP, IMPORTANT, WARNING and CAUTION to info, success, neutral, warning and danger. Neutral adds emphasis without implying a status. An unknown leading alert marker is stripped and its text stays in an ordinary quotation.
- Render `---`, `***` and `___` lines as semantic separators using Divider. `***` and `___` are dividers even directly after prose. A `---` line is a divider at the start of the source or after a blank line or another block. Directly under paragraph text it stays a Setext heading underline, as in CommonMark and the earlier renderer. A Setext underline now also turns a paragraph of several lines into one heading, as CommonMark specifies. Table delimiters retain their interpretation. Direct imports and individual wrappers also register Divider when their content uses thematic breaks.

## Component size

`pnpm --filter @kimen/elements run size` measures the minified,
Brotli-compressed component with Node 26 and pnpm 12.20.

| Measurement | Marked implementation | Compact tokenizer | Target |
| --- | ---: | ---: | ---: |
| Marginal | 29.45 kB | 5.66 kB | Under 8 kB |
| Standalone with Stencil runtime | 48.20 kB | 24.48 kB | Under 24.5 kB |

## Gherkin

```gherkin
Feature: ki-markdown renders readable Markdown inside the Kimen trust boundary
  A reader can follow a formatted answer while it is arriving.

  # S1
  Scenario: Read the current Markdown source
    Given the element contains the Markdown heading "# Workspace"
    When the author supplies "# Release" through src-text
    Then "Release" is the level-three heading and the source heading is replaced

  # S2
  Scenario: Keep HTML and disallowed links inert
    Given the source contains raw markup, a disallowed destination and a relative link
    When the reader views the Markdown
    Then the markup and rejected link label remain visible as text
    And the relative link can be followed

  # S3
  Scenario: Respect the host's URL origins
    Given a guarded surface permits only "https://docs.example"
    When it renders Markdown links and enabled images for that origin and other destinations
    Then only absolute URLs for "https://docs.example" become links or images

  # S4
  Scenario: Keep streamed code and tables readable
    Given a streamed answer contains an open TypeScript fence and an incomplete table row
    When more code and table cells arrive
    Then the known code and table content keep their presentation
    And the received content appears without replacing the existing code block and table

  # S5
  Scenario: Read A2UI content text as Markdown
    Given an A2UI content Text supplies "## Workspace" and an A2UI button has a Markdown-looking label
    When the surface is converted
    Then content Text goes through the Markdown element
    And the button label stays literal text

  # S6
  Scenario: Control when images can load
    Given the source has an allowed image and a disallowed image
    When the author enables image loading
    Then the allowed image appears with its alternative text
    And the other image is still represented by its alternative text only

  # S7
  Scenario: Reach Markdown controls by keyboard
    Given an answer has a link next to a copyable code sample
    When the reader navigates with Tab
    Then the link and code controls receive visible focus in document order

  # S8
  Scenario: Read the structure through assistive technology
    Given an answer has headings, a task list, a table, an external link and a TypeScript sample
    When assistive technology reads the answer
    Then it exposes the heading levels, list state and table headers
    And it names the external link with the new-tab announcement and the sample by language

  # S9
  Scenario: Restyle inline code
    Given the page assigns a custom Markdown inline-code fill
    When the reader views an inline command
    Then the inline command uses the assigned fill

  # S10
  Scenario: Read under system accessibility preferences
    Given forced colors and reduced motion are active
    When the reader reads the answer and focuses its link
    Then the link has visible focus and the answer updates without animation

  # S11
  Scenario: Read a quote in a right-to-left layout
    Given the answer is in a right-to-left interface
    When the reader views a quote
    Then the quote indents from the right and its marker is on the right

  # S12
  Scenario: Copy a snippet on a coarse pointer
    Given touch density is active on a coarse pointer
    When the reader reaches for the sample's Copy code button
    Then its hit area spans at least 44 CSS pixels in each direction

  # S13
  Scenario: Read Markdown emphasis and notes
    Given an answer uses strong emphasis, strikethrough, inline code and a NOTE marker
    When the reader views the answer
    Then the emphasis and code retain their distinct formatting
    And the note text is presented in a Kimen Note

  # S14
  Scenario: Read completed and pending tasks
    Given an answer names a completed task and a pending task
    When the reader views the task list
    Then each checkbox exposes its task name and checked state without allowing changes
    And the checkboxes use the Kimen Checkbox rest-state tokens

  # S15
  Scenario: Read GitHub alerts
    Given an answer uses NOTE, TIP, IMPORTANT, WARNING, CAUTION and an unknown alert type
    When the reader views the answer
    Then the known alerts use the info, success, neutral, warning and danger Note tones respectively
    And the unknown alert is an ordinary quotation
    And no alert marker is visible

  # S16
  Scenario: Find thematic breaks
    Given an answer separates passages with "---", "***" and "___" lines and underlines a title with "---"
    When the reader views the answer
    Then each separating line is presented as a Kimen Divider with separator semantics
    And the underlined title is a heading

  # S17
  Scenario: Read aligned lists
    Given an answer contains task, ordered and unordered lists at the same depth
    When the page assigns a shared Markdown list indent
    Then all three lists start their text at that indent
    And the bullets, numbers and checkboxes share a marker column
```
