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

  # S9
  Scenario: An application reopens the viewer immediately after closing it
    Given the viewer displays Dunes
    When the application closes the viewer and then opens Coast
    Then Coast remains open in the modal

  # S10
  Scenario: Mouse dragging pans a zoomed image
    Given the viewer has magnified Dunes
    When the person drags the image with a mouse
    Then the stage reveals another part of Dunes
    And Dunes remains the active image

  # S11
  Scenario: A thumbnail activates only a valid gallery item
    Given Coast is a thumbnail with an item ID
    When the application adds a gallery with that item ID
    Then Coast becomes a viewer invoker

  # S12
  Scenario: A small thumbnail keeps its frame and a usable button
    Given Coast has a 32 pixel wide 16:9 frame
    When Coast becomes a viewer invoker
    Then the frame remains 16:9
    And the button reaches the minimum pointer target size
```

## Scenario family coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S5, S8, S9, S10, S11, S12 | |
| Keyboard path | S2, S7 | |
| Assistive-tech outcome | S2, S3 | |
| Theming | S6 | |
| Form participation | N/A | This component does not submit form values. |

## Derived from

- Modality, scrim, and focus containment and return derive from `ki-dialog`.
- The stage and thumbnails reuse `ki-image`. The stage has an inset corner and sits within the dialog’s elevation. The thumbnail and download controls derive from quaternary `ki-icon-button` states and the image invoker uses the shared minimum target around its media frame.
- Navigation, current thumbnail, position naming, and logical swipe derive from `ki-carousel`. Toolbar and navigation controls derive from `ki-icon-button`.

## Public API

- Supply `items` as an array of `{ id?, src, alt, caption? }` or use direct `ki-lightbox-item` children. The `open` property controls visibility and `index` is zero-based. `show(index, invoker)` opens from an external control. Use `ki-image lightbox="viewer-id" lightbox-item="item-id"` to reference a unique item in the same tree. A declared item uses its HTML `id`; an array item uses its `id` field. The invoker is available only when the item resolves and remains focusable if its thumbnail fails.
- The active alt text names the dialog. `label` provides fallback text, and `counter-label` accepts `{index}` and `{count}` placeholders. Counter numbers are one-based. Captions are text.
- Navigation is bounded. Zoom resets with navigation or close. With zoom enabled, mouse dragging pans the stage, and native touch and keyboard scrolling are available. Keyboard navigation follows the reading direction and Escape dismisses the modal. The download link uses the current image URL and follows browser download behavior.
- `ki-image` may be used inside a carousel slide to open the lightbox. The viewer uses its own stage and controls so its image can zoom independently of slide navigation.
