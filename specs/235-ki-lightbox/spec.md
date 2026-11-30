# ki-lightbox shows an image gallery in a modal

Inspect the active image, move across the gallery and return to the opener.

## Behavior contract

```gherkin
Feature: ki-lightbox shows an image gallery in a modal
  Inspect the active image, move across the gallery and return to the opener.

  # S1
  Scenario: Next changes the displayed image
    Given the gallery displays Dunes and has Coast next
    When the person activates Next image
    Then the viewer displays Coast and its caption
    And the viewer position reads 2 of 2

  # S2
  Scenario: Escape closes and restores focus
    Given the viewer was opened from the Coast thumbnail
    When the person presses Escape
    Then the modal closes and focus returns to the Coast thumbnail

  # S3
  Scenario: The dialog is named after its current image
    Given the gallery displays Coast
    When assistive technology reads the viewer
    Then the modal dialog is named Coast
    And the current thumbnail and polite counter identify position 2 of 2

  # S4
  Scenario: A swipe advances the viewer
    Given the gallery displays Dunes and has Coast next
    When the person swipes left across Dunes
    Then the viewer displays Coast

  # S5
  Scenario: Zoom magnifies the displayed image
    Given the viewer displays Coast at its initial scale
    When the person activates Zoom in
    Then Coast is magnified within the image stage

  # S6
  Scenario: The stage follows its component token
    Given the viewer displays Coast
    When the consumer overrides the stage background token
    Then the stage shows the new background

  # S7
  Scenario: The keyboard advances the gallery
    Given the gallery displays Dunes and has Coast next
    When the person presses the right arrow
    Then the viewer displays Coast

  # S8
  Scenario: Download targets the displayed image
    Given the gallery displays Coast
    When the person inspects Download image
    Then the download targets the Coast source
```

## Scenario family coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S5, S8 | |
| Keyboard path | S2, S7 | |
| Assistive-tech outcome | S2, S3 | |
| Theming | S6 | |
| Form participation | N/A | This component does not submit form values. |

## Derived from

- Modality, scrim, and focus containment and return derive from `ki-dialog`.
- The stage and thumbnails reuse `ki-image`. The image stage uses a medium corner and dialog elevation.
- Navigation, current thumbnail, position naming, and logical swipe derive from `ki-carousel`. Toolbar and navigation controls derive from `ki-icon-button`.

## Public API

- Supply `items` as an array of `{ src, alt, caption? }` or use direct `ki-lightbox-item` children. The `open` property controls visibility and `index` is zero-based. `show(index, invoker)` opens from an external control. `ki-image lightbox="id"` also acts as a gallery invoker in the same tree.
- The active alt text names the dialog. `label` provides fallback text, and `counter-label` accepts `{index}` and `{count}` placeholders. Counter numbers are one-based. Captions are text.
- Navigation is bounded. Zoom resets with navigation or close. Keyboard navigation follows the reading direction and Escape dismisses the modal. The download link uses the current image URL and follows browser download behavior.
- `ki-image` may be used inside a carousel slide to open the lightbox. The viewer uses its own stage and controls so its image can zoom independently of slide navigation.
