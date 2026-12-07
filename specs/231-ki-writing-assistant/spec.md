# Review suggestions and keep writing history

## Public contract

The same-root editor is addressed by `for`. It can be a `ki-textarea`, `ki-input`, or a custom editor with a writable string `value` and a compatible read-only property. Action options support nested tone and translation choices. Actions and Stop are host requests. The supplied `suggestion` is compared as literal before/after text and never replaces the field until acceptance. Each accepted rewrite is saved, and `versions` accepts prior text as well as a numeric count for host-managed history. A numeric count alone cannot provide previous text, so version requests are reported to the host in that mode. Loading temporarily locks the editor and marks it busy. Ctrl/Command+Shift+Z moves back and Ctrl/Command+Y moves forward. Accept, reject and version changes are events.

Each writing action carries a request ID. A JavaScript host passes that ID to `completeSuggestion(requestId, text)` when the rewrite is ready. Changing the attached editor, changing its draft, stopping, or superseding a request invalidates its response. The `suggestion` property still supplies a direct comparison. After invalidating a pending request, use the correlated method for its subsequent responses.

## Derived from

- The toolbar follows `ki-prompt-input` and `ki-textarea`, with a hairline and quaternary `ki-icon-button` controls.
- Actions use the anchored `ki-menu`. Working feedback uses `ki-spinner` and a secondary `ki-button`.
- The comparison sits on a `ki-card` surface and uses `ki-code` plain text with a `ki-list-item` selection tint for the suggested rewrite. Accepted AI content uses `ki-ai-label`.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S5, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3, S9, S10 | |
| Form participation | N/A | The existing editor retains ownership of form values and submission. |
| Theming | S7 | |

## Behavior contract

```gherkin
Feature: Review suggestions and keep writing history

  # S1
  Scenario: An accepted rewrite is added to history
    Given an editor and a proposed rewrite
    When the writer accepts the rewrite
    Then the editor contains the rewrite and can return to the original

  # S2
  Scenario: A keyboard shortcut returns to the previous version
    Given the editor has two versions and the newest is focused
    When the writer presses Ctrl+Shift+Z
    Then the previous text is restored

  # S3
  Scenario: Writing marks the editor busy and offers Stop
    Given an attached editor
    When the host starts writing
    Then the editor exposes its busy state and Stop is reachable

  # S4
  Scenario: Rejecting a suggestion preserves the editor text
    Given an editor and a proposed rewrite
    When the writer rejects the rewrite
    Then the editor text remains unchanged and the suggestion is dismissed

  # S5
  Scenario: Choosing a length or tone requests that action
    Given the writing actions are available
    When the writer chooses "Make it shorter"
    Then the host receives the action and current editor text

  # S6
  Scenario: Rewrite comparisons expose both versions as text
    Given a rewrite containing angle brackets
    When the writer reviews the comparison
    Then the original and rewrite appear as labeled literal text

  # S7
  Scenario: The toolbar follows its theme token
    Given a writing assistant toolbar
    When the page changes the toolbar surface token
    Then the toolbar displays the new surface colour

  # S8
  Scenario: A late rewrite stays with its original draft
    Given an outstanding rewrite request and a different attached editor
    When the first editor’s response arrives
    Then the comparison stays closed and the new editor keeps its draft

  # S9
  Scenario: The suggestions list has an accessible menu name
    Given the editor offers writing suggestions
    When the user opens the writing assistant
    Then assistive technology announces the suggestions as the "Writing assistant" menu
    And the editor has no prohibited naming attributes

  # S10
  Scenario: An accepted rewrite discloses its provenance
    Given the assistant has applied an accepted rewrite
    When the writer opens Generated
    Then the named provenance popover explains the source of the text
```
