Feature: Display a keyboard shortcut with ki-kbd

  # S1
  Scenario: Render a platform chord
    Given a shortcut written as "Mod+K"
    When a reader views the shortcut
    Then it shows the platform modifier followed by K as separate keycaps

  # S2
  Scenario: Expose the names of symbolic keys
    Given an Apple shortcut with the Command and Return glyphs
    When assistive technology reads the shortcut
    Then it reads Command and Enter in order

  # S3
  Scenario: Theme the keycap surface
    Given a shortcut with a reassigned keycap surface token
    When a reader views the shortcut
    Then the keycap uses the reassigned surface

  # Family: core behavior (2026-12-11 amendment)
  # S4
  Scenario: Show localized key names
    Given a Spanish page with a Ctrl, Shift and K shortcut on a platform that is not Apple
    When a reader views the shortcut
    Then it shows Ctrl, Mayús and K as separate keycaps

  # S5
  Scenario: Draw a combination in one keycap
    Given a shortcut with the combined option and the Option and Space keys
    When a reader views the shortcut
    Then it shows both keys inside a single keycap

  # Family: assistive-tech outcome (2026-12-11 amendment)
  # S6
  Scenario: Name a combined keycap with its spoken key names
    Given a combined Apple shortcut with the Command and Return glyphs
    When assistive technology reads the shortcut
    Then it reads one name made of Command and Enter in order
