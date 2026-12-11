# Feature Specification — PromptInput

**Branch** `feat/372-ki-prompt-input` · **Issue** #372 · **Date** 2026-11-20

`<ki-prompt-input>` is the assistant's multiline composer. It accepts local attachments and exposes send and stop requests to the application. The design-system PromptInput preview guides the layout. Current Kimen elements and tokens govern the implementation.

## Scope

- Auto-grow the native textarea until `--ki-prompt-input-max-height`, then scroll. Expose a required accessible name through `label`.
- Validate attachments uniformly across picker, drop and paste. Expose accepted files in a named list with keyboard-operable removal and report rejections in a polite live region.
- Let the application drive `idle`, `submitted` and `streaming`. Emit `ki-submit` and `ki-stop` as requests. Compose a model picker or other controls in `tools` and supplementary items in `attachments`.
- Register the component through generated catalog, wrapper and documentation surfaces. The guarded renderer applies its existing declared-action and URL policies.

## Interpretations

Each entry is an agent's choice, pending founder confirmation, except I-5, which the founder confirmed on 2026-11-21 (`154-action-per-event`).

- **I-1 Draft lifecycle.** A send requires non-whitespace text or an accepted file, carries the original text and a snapshot of the files, then clears the draft and returns focus to the textarea. The application sets `status`. `submitted` disables Send, and `streaming` exposes Stop and the writing status. People may prepare the next draft in either busy state. Enter used as a send shortcut does not insert a newline while busy. Composition keystrokes, repeated keydown, and Shift+Enter have their normal editing behavior without sending.
- **I-2 Attachments.** `max-size` is bytes per file. Omitted or invalid limits are unrestricted, zero is enforceable, and fractional counts are rounded down. MIME types and extensions are case-insensitive. The limits apply when new files arrive. Clearing `accept` removes previously selected files so they cannot be sent while hidden. Keep valid files in arrival order even if their batch contains rejections. Accepted files and supplementary items share the named list when attachments are enabled. The application owns supplementary items and the tools slot, including the model picker. A disabled composer makes both slots inert.
- **I-3 Form.** `name` contributes current text to the enclosing native form. Files are available in `ki-submit`. Form reset restores the initial `value` attribute and clears component-owned attachments and rejection messages. Composer Send remains a surface event even in a form.
- **I-4 Localization.** English defaults for action names, writing status and attachment feedback are overridable props. Rejection messages identify the affected file and reason.
- **I-5 Catalog.** Both declared events can activate a bound surface action, using the composer status to choose the applicable event. Submit forwards the scalar text and Stop forwards the current scalar props through the guarded renderer. Local `File` objects stay in the DOM event.
- **I-6 Theme and documentation.** Both themes use the raised semantic surface `--ki-surface-s1`, the repository's current name for the preview's `--ki-surface-raised`, with theme-specific geometry inherited from those aliases. The three toolbar buttons use native controls and the existing ghost, primary, and secondary button palette to keep the standalone bundle within its limit. Touch density expands the actual targets. The attachment chip shows its filename and removal control. The co-located site and Storybook docs are the canonical component pages. A flat MDX entry links to the same documentation for compatibility with the issue's path. The API declaration follows the gate's major classification for additions to generated loader namespaces.

## Amendment — 2026-11-29

Lot W9 adds a single enclosure ring when the draft has focus, with individual keyboard focus for the toolbar buttons. Draft text cannot contribute to the composer’s intrinsic width. The editor grows as text wraps, including trailing spaces, and scrolls once it exceeds the existing height cap.

## Amendment — 2026-12-11 (top slot and busy bar)

- **Top slot.** `top` holds context above the field inside the painted composer, such as context chips or a quoted passage. It comes first in reading order, before the attachment list and the text field, and carries no role: the application names its content, for example with a labelled list. It is hidden while empty, it is inert in a disabled composer, and drops and pastes keep attaching files because it lies inside the enclosure.
- **Busy bar.** `busy-layout="bar"` opts in. While `status` is `submitted` or `streaming`, the field, the attachment list, Attach files and the tools are hidden, not removed, so the draft, history and attachments survive. The toolbar keeps the one polite status region and shows `busy-message` ("Thinking…") in both states, so the announcement is spoken once for a whole response, and Stop emits `ki-stop` in both states. The toolbar also carries the `busy` part. The default `field` layout is unchanged. Focus moves to Stop when the field hides while focus was inside the composer, and returns to the field when the response ends only if it was still on Stop. Files dropped while the bar is shown are not accepted.

## Mention and command API

- `triggers` accepts a property array or a JSON attribute. The default triggers are `@` and `/`. An empty array disables suggestions. The application supplies matching results through the `respond` callback on `ki-suggest`; stale responses are ignored.
- The composer keeps its string `value` and native form entry. `ki-submit` adds structured tokens with `id`, `kind` and `label` when the draft contains mentions or commands. Typing, selection replacements and atomic deletions share undo and redo with insertion.
- The native multiline textbox controls a named listbox and retains focus. Named groups identify related results. `mention-results-label` localizes the polite availability announcement.
- The editor derives from the shipped `ki-prompt-input`, suggestion geometry and rows from `ki-menu`, active options from `ki-combobox`, and token corners from the extra-small button scale. The overlay uses the shared anchored overlay behavior.
- Guarded actions continue to handle Send and Stop. Suggestion requests carry an application callback.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S22, S23, S26, S29, S32, S33, S34, S37 | |
| Keyboard path | S8, S9, S10, S11, S21, S24, S27, S28, S30, S35, S36, S39 | |
| Assistive-tech outcome | S12, S26, S38 | |
| Form participation | S13, S14, S15, S31 | |
| Theming | S16, S17, S18, S19, S20, S25 | |

## Behavior Contract

```gherkin
Feature: ki-prompt-input composes an assistant message
  People can write a message, attach local files, send the draft and stop a response.

  # S1
  Scenario: Send delivers the draft and returns focus to the composer
    Given a composer with the draft "Summarise the incidents" and an accepted CSV file
    When the person activates Send
    Then the send event reports the original text and file
    And the draft is cleared and focus is in the text field

  # S2
  Scenario: The multiline draft grows and scrolls at its height limit
    Given a composer showing one line of text
    When the person enters enough lines to reach the height limit
    Then the text field grows to the limit and scrolls to reveal the rest

  # S3
  Scenario Outline: The same file is accepted from each attachment source
    Given a composer accepting CSV files up to 10 bytes
    When the person adds incidents.csv using <source>
    Then incidents.csv is listed as an attachment

    Examples:
      | source   |
      | picker   |
      | drop     |
      | paste    |

  # S4
  Scenario Outline: Rejected files explain why they were skipped
    Given a composer accepting up to two CSV files of at most 10 bytes each with one file already attached
    When the person drops a batch containing <file>
    Then the rejected file is absent from the attachment list
    And the composer identifies <reason> beside the draft

    Examples:
      | file                   | reason          |
      | photo.png              | unsupported type |
      | oversized.csv          | excessive size   |
      | a third valid CSV file | file count limit |

  # S5
  Scenario: Streaming offers Stop and emits the stop request
    Given the assistant is streaming a response
    When the person activates Stop
    Then a stop event is emitted and the text draft is preserved

  # S6
  Scenario: A submitted request prevents a repeated send
    Given the composer has draft text and a request is submitted
    When the person presses Enter
    Then no send event is emitted and the draft is preserved

  # S7
  Scenario: Attachments are unavailable without accepted types
    Given a composer with no accepted file types
    When the person drops a CSV file
    Then the Attach files control and attachment list are absent

  # S8
  Scenario: Enter sends a ready draft by default
    Given an idle composer focused with the draft "Hello"
    When the person presses Enter
    Then a send event reports "Hello" without a trailing newline

  # S9
  Scenario Outline: Newline shortcuts preserve a multiline draft
    Given a focused composer configured for <mode> with draft "Hello"
    When the person uses <keys> <press>
    Then the draft gains <newlines> and no send event is emitted

    Examples:
      | mode      | keys        | press             | newlines       |
      | enter     | Shift+Enter | once              | one newline    |
      | mod-enter | Enter       | once              | one newline    |
      | mod-enter | Shift+Enter | once              | one newline    |
      | enter     | Shift+Enter | held for repeats  | three newlines |
      | mod-enter | Enter       | held for repeats  | three newlines |
      | mod-enter | Shift+Enter | held for repeats  | three newlines |

  # S10
  Scenario Outline: Modifier Enter sends in modifier mode
    Given a focused composer configured for mod-enter with a ready draft
    When the person presses <keys>
    Then the draft is sent

    Examples:
      | keys          |
      | Control+Enter |
      | Meta+Enter    |

  # S11
  Scenario: The keyboard removes an attachment and returns to the draft
    Given focus is on the button named "Remove incidents.csv"
    When the person presses Space
    Then the attachment is removed and focus returns to the text field

  # S12
  Scenario: Composer controls expose names and live feedback
    Given a composer named "Message Kimen Assistant" with incidents.csv attached
    When the assistant starts streaming
    Then assistive technology can identify the text field, the Attachments list, and the Remove and Stop controls
    And "Writing…" is exposed as a polite status update

  # S13
  Scenario: A named composer contributes its text to the enclosing form
    Given a form containing an enabled composer named "message" with an edited text draft and one attachment
    When the form data is collected
    Then "message" contains the current text draft

  # S14
  Scenario: Reset restores the initial text and clears attachments
    Given the form's composer had initial text "Hello" and now has edited text and a file
    When the enclosing form is reset
    Then the composer contains "Hello" and no attachments

  # S15
  Scenario: A disabled fieldset disables the composer
    Given the composer is inside an enabled fieldset with a ready draft
    When the fieldset is disabled
    Then the composer cannot be edited or sent and contributes no form value

  # S16
  Scenario: A semantic surface override repaints the composer
    Given a composer under a Kimen theme
    When the raised surface token is changed
    Then the composer surface uses the new colour

  # S17
  Scenario: Right-to-left direction mirrors the composer controls
    Given a composer with an attach control before its send control
    When the region uses right-to-left direction
    Then the attach control is at inline-start and the send control at inline-end

  # S18
  Scenario: Touch density enlarges control targets
    Given a composer on a coarse pointer with standard density
    When the region requests touch density
    Then attachment and send controls activate within the enlarged targets

  # S19
  Scenario: Forced colours retain a visible focus indicator
    Given a composer displayed in forced colours
    When the text field receives keyboard focus
    Then the field retains a visible border and focus indicator

  # S20
  Scenario: Reduced motion changes the writing state without animation
    Given a composer under a reduced-motion preference
    When the assistant starts streaming
    Then the Stop control and writing status appear without animation

  # S21
  Scenario Outline: Editing focus is visible on the composer enclosure
    Given an unfocused message composer
    When the person focuses the draft with <method>
    Then a single focus indicator follows the outline of the composer enclosure

    Examples:
      | method       |
      | a click      |
      | the Tab key  |

  # S22
  Scenario: Draft growth keeps the composer's width steady in a row
    Given a narrow row sized to fit its controls beside an empty composer
    When the person types a draft wider than the initial composer
    Then the composer keeps its initial width

  # S23
  Scenario: A wrapping draft grows without scrolling until its height limit
    Given a narrow composer showing one line of text
    When the person types words followed by spaces until the draft passes the height limit
    Then each wrapping step fits in the visible draft through the height limit
    And the draft scrolls once there is more text than fits at the limit

  # S24
  Scenario Outline: Composer actions retain individual keyboard focus indicators
    Given a composer with an enabled <action> control
    When the person tabs to <action>
    Then the <action> control shows its own focus indicator

    Examples:
      | action       |
      | Attach files |
      | Send         |
      | Stop         |

  # S25
  Scenario: The onmars composer focus ring follows the large button corner
    Given an empty onmars composer and a large button
    When the person focuses the draft
    Then the empty draft and button have the same height
    And the field and button have the same corner radius
    And the field shows one focus indicator around its outline

  # S26
  Scenario: Request matching mentions
    Given a composer with mention suggestions enabled
    When the writer types @an
    Then a suggestion request reports @ and an and a named listbox can show matches

  # S27
  Scenario: Insert a command using the keyboard
    Given the command results for /c include Chart and Compare
    When the writer selects Compare using the keyboard
    Then one Compare token is inserted and the draft remains open

  # S28
  Scenario: Delete a mention as one piece
    Given a draft contains an inserted q3-runs.csv mention with the caret after the mention
    When the writer presses Backspace
    Then the entire mention is removed

  # S29
  Scenario: Send structured mentions alongside the text
    Given a draft contains an inserted q3-runs.csv mention
    When the writer sends the draft
    Then the submission reports the text and a token with its id, kind and label

  # S30
  Scenario: Dismiss results without accepting a suggestion
    Given a composer has an open list of mention results
    When the writer presses Escape
    Then the results close and focus and draft text remain in the composer

  # S31
  Scenario: Preserve native form text when using mentions
    Given a named composer contains an inserted q3-runs.csv mention
    When the application reads native form data
    Then the form entry is the plain draft text

  # S32
  Scenario: Context in the top slot sits above the field inside the composer
    Given a composer with a context chip and a quoted passage in its top slot
    When the person reads the composer in order
    Then the chip and the quote come before the attachment list and the text field
    And they lie inside the composer enclosure

  # S33
  Scenario: Top content leaves file drops working
    Given a composer accepting CSV files with a context chip in its top slot
    When the person drops incidents.csv onto the context chip
    Then incidents.csv is listed as an attachment

  # S34
  Scenario Outline: The busy bar replaces the field while a response is pending
    Given a composer using the bar layout with the draft "Next message"
    When the application sets the status to <status>
    Then the text field, attachment list, Attach files and tools are hidden
    And the bar shows "Thinking…" and Stop
    And the draft "Next message" is preserved

    Examples:
      | status    |
      | submitted |
      | streaming |

  # S35
  Scenario: Focus moves to Stop when the field gives way to the bar
    Given a composer using the bar layout with focus in the text field
    When the application sets the status to submitted
    Then focus is on Stop

  # S36
  Scenario: Focus returns to the field when the response ends
    Given a composer using the bar layout with focus on Stop and the draft "Next message"
    When the application sets the status to idle
    Then the text field shows "Next message" and has focus

  # S37
  Scenario: The default layout keeps the field while streaming
    Given a composer that does not use the bar layout
    When the application sets the status to streaming
    Then the text field remains and "Writing…" is the status

  # S38
  Scenario: The bar status is announced once
    Given a composer using the bar layout with the status submitted
    When the application sets the status to streaming
    Then one polite status region still reads "Thinking…"

  # S39
  Scenario: Stop in the bar is operable by keyboard
    Given a composer using the bar layout with the status submitted, the draft "Next message" and focus on Stop
    When the person presses Enter
    Then a stop event is emitted and the draft is preserved
```

## Founder amendment (2026-11-29, X9)

The onmars composer field pairs its large control height with the large button corner. The single enclosure focus indicator follows that corner. Material 3 retains its original field corner.
