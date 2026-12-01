# Navigate the sections of a document

## Public API

Use `for` to identify a content region in the same document or shadow root and `levels` to select a heading level or inclusive range, default `2-3`. `label` defaults to On this page. Headings without IDs receive unique IDs. Provide authored anchor navigation in the default slot for script-free pages or when no target is found. Catalog exclusion is intentional because `for` resolves and can move focus to content outside the guarded surface, and guarded documents do not provide region IDs.

The table of contents follows the nearest vertical viewport that can scroll, including a viewport inside a shadow root. Generated links keep the document’s route and query when setting the section fragment.

## Derived from

Entries take their shape and current-place tint and ink from `ki-sidebar-item`. Navigation uses native links, as in `ki-link`. The current entry also carries an inline marker. The caption follows `ki-sidebar-group`. The divider follows `ki-divider`.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S5 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | This component does not submit form data. |
| Theming | S4 | |

## Gherkin scenarios

```gherkin
Feature: Navigate the sections of a document with ki-toc

  # S1
  Scenario: Follow the section being read
    Given a scrollable article with Install, Setup and Reference sections
    When the reader scrolls Setup past the top reading line
    Then Setup becomes the current link

  # S2
  Scenario: Move focus to the selected heading
    Given the Setup link has keyboard focus
    When the reader presses Enter
    Then the article scrolls to Setup and the Setup heading receives focus

  # S3
  Scenario: Expose the landmark and the current location
    Given a table of contents labeled On this page
    When assistive technology inspects the navigation
    Then the navigation has that name and exactly one link is marked current for location

  # S4
  Scenario: Reassign the current entry ink
    Given a table of contents with its current ink overridden
    When the reader views the current entry
    Then the entry uses the reassigned ink

  # S5
  Scenario: Refresh after the document changes
    Given a table of contents indexing level-two headings
    When the author adds a level-two heading
    Then a link with a distinct destination appears for the new section
```
