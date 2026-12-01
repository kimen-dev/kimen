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
