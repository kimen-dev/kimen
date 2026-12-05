# ki-file-card

## Derived from

The enclosure derives from `ki-card`, the file tile from `ki-icon`, progress from `ki-progress`, errors from `ki-status`, and actions from `ki-icon-button`.

## API choices

`name`, `type`, `size`, `state`, `progress`, `thumbnail` and `action` follow the card. Remove and download requests use `ki-file-action`. The app supplies any error details and performs the action.

File sizes and progress percentages use `locale`. Decimal file sizes promote to the next unit when rounding reaches 1000.

The host can pass an image `Blob` through `thumbnailBlob`. The card owns its temporary preview and falls back to the file icon if it cannot display the image. An absent Blob lets the card use its existing `thumbnail` URL. The Blob property is unavailable to declarative callers and the URL policy continues to reject `blob:`.

## Scenario family coverage

| Family | Scenarios | Notes |
| --- | --- | --- |
| Core behavior | S1, S2, S4, S6, S7 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3, S4 | |
| Form participation | N/A | This surface does not contribute a value to a form. |
| Theming | S5 | |

## Gherkin

```gherkin
Feature: ki-file-card recognize and act on an attached file

  # S1
  Scenario: Read attachment identity and size
    Given a CSV attachment named q3-runs.csv with 1468006 bytes
    When the reader views the attachment
    Then the name, CSV type and 1.5 MB size are visible

  # S2
  Scenario: Remove an attachment by keyboard
    Given the Remove q3-runs.csv control has focus
    When the reader presses Enter
    Then one remove request identifies q3-runs.csv

  # S3
  Scenario: Expose upload progress
    Given q3-runs.csv is uploading
    When its progress reaches 64 percent
    Then a named progress indicator and polite status expose 64 percent

  # S4
  Scenario: Show the upload failure
    Given recording.mov is uploading with an application-supplied error
    When the upload fails
    Then a polite status exposes the error

  # S5
  Scenario: Retheme the file surface
    Given a file card with an overridden enclosure background
    When the reader views the file
    Then the enclosure uses the assigned background

  # S6
  Scenario: A host-supplied image appears in the file tile
    Given an attachment named preview.png with an image Blob supplied by the application
    When the reader views the attachment
    Then its file tile displays the image preview

  # S7
  Scenario: An unreadable image falls back to the file icon
    Given an attachment whose application-supplied Blob cannot be decoded as an image
    When the reader views the attachment
    Then its file tile displays the file-type icon
```
