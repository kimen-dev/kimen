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
