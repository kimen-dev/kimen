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
