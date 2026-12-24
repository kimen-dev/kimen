Feature: Rating displays a score or collects a choice on a small scale

  # S1
  Scenario: Show the score with half-step artwork
    Given an average rating of 4.3 out of 5
    When the read-only rating appears
    Then the visible score reads "4.3"
    And the artwork shows four and a half filled stars

  # S2
  Scenario: Choose a whole-star rating
    Given Usefulness has no selection and offers five stars
    When the person selects three stars
    Then three stars fill and the visible score reads "3 of 5"
    And one change event reports 3

  # S3
  Scenario: Choose a half-star rating
    Given Usefulness offers half-star steps
    When the person selects the first half of the third star
    Then two and a half stars fill and the visible score reads "2.5 of 5"
    And one change event reports 2.5

  # S4
  Scenario: Enter at the selected radio
    Given Usefulness has three stars selected
    When the person tabs into the rating
    Then focus lands on the radio for three stars
    And the value stays the same

  # S5
  Scenario: Wrap forward with the arrow keys
    Given the focused rating is at five of five stars
    When the person presses ArrowRight
    Then focus moves to one star and selects it
    And one change event reports 1

  # S6
  Scenario: Select the focused option with Space
    Given focus is on the first radio of an unrated score
    When the person presses Space
    Then one star is selected and one change event reports 1

  # S7
  Scenario: Move visually right in right-to-left content
    Given three stars are focused in a right-to-left rating
    When the person presses ArrowRight
    Then focus moves to two stars and selects them

  # S8
  Scenario: Describe a read-only score with one image
    Given an average rating of 4.2 out of 5
    When assistive technology reads the rating
    Then it finds one image named "Rated 4.2 out of 5"

  # S9
  Scenario: Expose the group and its selected choice
    Given Usefulness has three stars selected
    When assistive technology reads the rating
    Then it finds a radiogroup named "Usefulness"
    And its radio named "3 stars" is checked

  # S10
  Scenario: Submit the selected score under the field name
    Given a form contains the field "usefulness" with a selected rating of 2.5
    When the person submits the form
    Then the submitted data contains one "usefulness" value of "2.5"

  # S11
  Scenario: Require a choice before submitting
    Given a required rating has no selection
    When the person attempts to submit its form
    Then the form reports that a rating is required

  # S12
  Scenario: Restore the initial score on reset
    Given Usefulness started at two stars and now has four stars selected
    When the person resets its form
    Then the checked choice and submitted value return to two stars

  # S13
  Scenario: Skip a rating in a disabled fieldset
    Given Usefulness has three stars selected in a disabled fieldset
    When the person tabs forward from before the rating
    Then focus skips the rating
    And the form data omits Usefulness

  # S14
  Scenario: Use the theme's filled and empty colours
    Given a theme overrides the rating's filled and empty colours
    When a three-star score is displayed on a five-star scale
    Then the filled and empty glyphs use the respective overrides

  # S15
  Scenario: Preserve filled and empty shapes in forced colours
    Given the display uses forced colours
    When a three-star score is displayed on a five-star scale
    Then filled and outlined glyphs remain distinguishable

  # S16
  Scenario: Change the score without motion
    Given the display requests reduced motion and two stars are selected
    When the person selects three stars
    Then the artwork updates without animation or transition

  # S17
  Scenario: Enlarge touch targets in a touch-density region
    Given a coarse pointer and a whole-star rating in a touch-density region
    When the rating appears
    Then every choice has a target at least 44 by 44 CSS pixels

  # S18
  Scenario: Diagnose an unavailable glyph in development
    Given the application has not imported zap
    When a rating requests zap in development
    Then the artwork uses stars
    And the console names the missing zap import only once

  # S19
  Scenario: Diagnose labels that still name stars
    Given the application imports heart and the choice labels still name stars
    When a heart rating appears in development
    Then the console warns that the choice labels must name hearts

  # S20
  Scenario: Present a rating in hearts
    Given the application imports heart and the choice labels name hearts
    When a two-heart rating appears on a five-heart scale
    Then the artwork shows two filled hearts and three outlined hearts
    And the choices are named for hearts

  # S21
  Scenario: Use the neutral tone by default
    Given a rating with no tone specified
    When the rating appears
    Then it reports the neutral tone
    And its filled glyphs use the neutral ink

  # S22
  Scenario: Emphasize a featured rating
    Given a rating with filled, half-filled and empty glyphs
    When the application sets the tone to primary
    Then the rating exposes the primary tone as an attribute
    And the filled areas use the primary ink
    And the outlined areas keep the empty glyph ink

  # S23
  Scenario: Keep glyphs legible in both Onmars schemes
    Given an Onmars rating in either tone with stars or hearts
    When it shows a score in light or dark mode
    Then its full, half-filled and empty glyphs have at least 3 to 1 contrast against the surface

  # S24
  Scenario: Keep the Material 3 glyph palette across tones
    Given a Material 3 rating in light or dark mode
    When the application changes its tone
    Then the filled and empty glyphs keep their Material 3 colours

  # S25
  Scenario: A controlled rating waits for the application's accepted score
    Given the application persists a controlled score of one star
    When the person retries selecting three stars after the first request was rejected
    Then the checked radio and submitted score stay at one until the application writes three
    And both attempts report the proposed score without emitting a change event

  # S26
  Scenario: Selecting the same star again reports a fresh activation
    Given three stars are already selected
    When the person activates the three-star choice again
    Then the activation reports three as both current and proposed
    And the selection stays at three without a change event

  # S27
  Scenario: Reset restores the initial controlled rating
    Given a controlled rating that started at one and was set to three by the application
    When the form is reset
    Then one star is checked and the form submits one
    And no activation or change event is emitted

  # S28
  Scenario: On-screen scores, names and validation can follow the page language
    Given the application supplies score patterns, star names and a required message for the page language
    When the rating displays zero, one or several stars
    Then the editable score and read-only accessible name use the localized score
    And the editable choices and unanswered validation use the supplied wording

  # S29
  Scenario: The label of a disabled rating dims with the control
    Given an enabled and a disabled rating
    When both appear
    Then the disabled label has the ink of a disabled text field label
