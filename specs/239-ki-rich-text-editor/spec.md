# ki-rich-text-editor

**Branch** `feat/080-rich-text-editor`

## Public contract

- A form-associated field with a visible `label`, `placeholder`, `name`,
  `required`, `maxlength`, `readonly`, `disabled`, `help-text` and
  `error-text`. Length is a soft maximum measured in UTF-16 code units of
  plain text, including one line break between blocks. Whitespace alone
  fails `required`. Disabled and readonly follow text field form semantics.
- `value` is a string in `format="html"` (default) or `format="markdown"`.
  The `value` attribute provides the reset default. Assignments are
  canonicalized and replace the draft silently. Changing format converts the
  current draft. HTML supports paragraphs, headings, bold, italic, inline code,
  links, flat ordered and unordered lists, and quotes. Markdown covers the
  same formats and treats raw HTML as text. Unsupported inline wrappers
  yield their text; media and active elements are discarded.
- Ctrl/Command+B and I toggle marks, Ctrl/Command+K opens link editing, and
  Ctrl/Command+Z and Shift+Z undo and redo. Ctrl+Y also redoes an edit.
  `toolbar` takes comma- or space-separated actions in display order, with
  `|` as a group separator. The toolbar uses one keyboard tab stop.
- Clipboard HTML is parsed in an inert template and rebuilt from an
  allowlisted model. Plain text is inserted literally. HTTP, HTTPS and
  relative destinations use the shared URL scheme policy, with guarded
  origin constraints when supplied by the catalog renderer. The editor
  accepts no live HTML from clipboard, drop or assigned values.
- Composed `input` reports a user edit, including formatting and history.
  Composed `change` reports the latest value when focus leaves the editor.
  Form submission always uses the current serialized value.

## Deviations from the card

- The specified format list governs the editor, so the prototype's underline
  action and shortcut are omitted. Paragraph and heading actions explicitly
  expose the supported block formats.
- The link action asks for a destination and preserves the selected text.
  The prototype uses a fixed demonstration destination. Compact native controls
  reuse the source component tokens and sit inside the shared toolbar.
- The initial document uses the `value` attribute or property. The editable
  surface and the serialized value share the component's allowlist.
- The footer retains the word count and identifies the active format.
  Toolbar, messages and counter labels are configurable.

## Derived from

| Part | Source |
| --- | --- |
| Label, editable frame, placeholder, focus, help and error | `ki-textarea` |
| Formatting groups and keyboard movement | `ki-toolbar` |
| Formatting tools and group dividers | `ki-icon-button` (small quaternary), `ki-button` selected corners, and `ki-divider` |
| Text, headings, lists, link and inline code | `ki-markdown` and `ki-link`, using field typography |
| Quote | `ki-markdown` layout and the `ki-textarea` field outline for a 3:1 quote rule |
| Format and word count footer | `ki-textarea` supporting text and count |
| Link editor | `ki-input` and `ki-button` in the small control scale to keep the inline panel compact |

## Scenario family coverage

| Family | Scenarios |
| --- | --- |
| Core behavior | S1, S6, S10, S11, S12, S16, S17 |
| Keyboard path | S2, S7 |
| Assistive-tech outcome | S3, S8 |
| Form participation | S4, S8, S9, S13, S14, S15 |
| Theming | S5 |

## Gherkin scenarios

```gherkin
Feature: Write and submit formatted text
  A rich-text field preserves supported formatting in HTML or Markdown.

  # S1
  Scenario: Formatting is reflected in the live value
    Given a draft containing "Release notes" as a paragraph
    When the writer applies bold to the selected words
    Then the live HTML value wraps the words in strong emphasis
    And an input event exposes the updated value

  # S2
  Scenario: A keyboard shortcut applies a mark
    Given the writer has selected "Release"
    When the writer presses Control or Command plus I
    Then "Release" becomes italic

  # S3
  Scenario: The editor and formatting state have accessible names
    Given "Release notes" is an editor with the caret in bold text
    When assistive technology inspects the editor
    Then it exposes a named multiline textbox and a named toolbar
    And the Bold action is pressed

  # S4
  Scenario: The form submits the selected value format
    Given a Markdown editor named "notes" containing a second-level heading "Release"
    When the form submits
    Then the form data contains "## Release" under "notes"

  # S5
  Scenario: A token override restyles the frame
    Given an editor with the frame radius set to "16px" through its token
    When the writer views the editor
    Then the frame has a radius of "16px"

  # S6
  Scenario: Pasted rich text keeps the supported formatting
    Given an empty editor and copied text with bold, a safe link and unsupported content
    When the writer pastes the copied content
    Then bold and the safe link remain
    And unsupported elements and attributes are removed

  # S7
  Scenario: Toolbar navigation uses one tab stop
    Given Bold and Italic are consecutive toolbar actions and Bold has focus
    When the writer presses the forward arrow
    Then Italic receives focus and is the toolbar's only tab stop

  # S8
  Scenario: An empty required editor reports its error
    Given a required editor named "notes" containing only whitespace
    When the form validates
    Then submission is blocked and the required error is shown

  # S9
  Scenario: An over-limit draft is preserved for revision
    Given an editor with a maximum length of five
    When the writer enters "Release"
    Then the full draft remains available but fails length validation

  # S10
  Scenario: Undo restores the previous draft
    Given the writer has just formatted "Release" as a quote
    When the writer activates Undo
    Then "Release" is restored to a paragraph

  # S11
  Scenario: Redo restores an undone edit
    Given the writer has undone formatting "Release" as a quote
    When the writer activates Redo
    Then "Release" becomes a quote again

  # S12
  Scenario: Leaving the editor commits its latest value
    Given the writer has changed the draft
    When focus leaves the entire editor
    Then one change event exposes the updated value

  # S13
  Scenario: Reset restores the initial draft
    Given a form editor initialized with "Draft" and edited to "Final"
    When the form resets
    Then the editor and form data contain the initial draft

  # S14
  Scenario: Readonly content remains available to the form
    Given a required readonly editor with an empty value
    When the form submits
    Then its empty value is included and formatting controls are unavailable

  # S15
  Scenario: Disabled content is omitted from the form
    Given an editor inside a disabled fieldset
    When the form submits
    Then the editor contributes no value and cannot be edited

  # S16
  Scenario: Guarded drafts keep only permitted content
    Given a guarded editor value containing an unsafe link and an unsupported element
    When the surface opens the draft
    Then the text remains available without the unsafe link or unsupported element

  # S17
  Scenario: A writer can set a link destination
    Given the writer has selected "Guide" and opened the Link action
    When the writer applies "/guide" as the destination
    Then the selected words become a link to "/guide"
```
