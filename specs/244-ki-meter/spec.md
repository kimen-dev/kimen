# Feature Specification: Read a measurement within a known range

## Contract

- A meter has a finite `min` and `max` with defaults 0 and 100. An invalid range uses 0 to 100. The visual level, the printed value and the accessible value clamp together. The catalog requires `label` and `value`.
- `variant` is bar, bullet or gauge. Bullet takes up to two distinct, interior, comma-separated `bands` and an optional `target`. Gauge takes an optional target. Targets clamp to the limits. The meter exposes target values with the localizable `target-label`.
- `thresholds` is an optional property containing closed records with an inclusive `at` value, a success, warning or danger `tone`, and `status` words. The highest reached threshold within the range supplies the state. Later records win ties. Explicit nonblank `status` and its `tone` take precedence. A state tone requires words and displays a corresponding icon. Thresholds add automatic state labels to the card's explicit tone and status.
- The track takes its corners, outline width and height from `--ki-meter-track-radius`, `--ki-meter-track-edge-width` and `--ki-meter-track-size`, its fill from `--ki-meter-track-color`, and the bar fill takes its corners from `--ki-meter-indicator-radius`. The defaults reproduce the shared progress radius and the data hairline, so a bare meter is unchanged. A flat bar sets small radii and a zero edge width.
- The printed level preserves measurement precision and includes `unit`. Meter state is also part of its accessible value text. The component is read-only and has no Tab stop or form participation.

## Derived from

- Track, fill and gauge strokes derive from `ki-progress`. The default fill uses the primary chart mark. Bullet bands derive from neutral surface levels, and the marker derives from `ki-indicator`. A token-backed track outline and a two-ink target keep the range and reference visible against adjacent paint.
- State ink derives from `ki-status`, state icons from `ki-icon`, and level typography from `ki-progress` and `ki-stat`.

## Gherkin Scenarios

```gherkin
Feature: Read a measurement within a known range

  # S1
  Scenario: Read a measured level as a bar
    Given a storage level of 72 GB on a scale from 0 to 100 GB
    When the reader views the meter
    Then the bar shows 72 percent of the track and the value reads "72 GB"

  # S2
  Scenario: Compare a measurement with a target
    Given a response time of 380 ms, a target of 450 ms and two band boundaries
    When the reader views the bullet meter
    Then the measurement, three neutral bands and target marker are visible

  # S3
  Scenario: Read a level and target on a gauge
    Given a score of 88 out of 100 and a target of 85
    When the reader views the gauge
    Then the half ring shows the level and the target
    And the value is visible inside the ring

  # S4
  Scenario: Hear the measurement, unit and active status
    Given a warning threshold at 90 percent labelled "Near the monthly limit"
    When quota usage reaches 90 percent
    Then a named meter exposes its bounds, level, unit and warning words
    And the warning displays an icon and the words

  # S5
  Scenario: Restyle a meter through its track token
    Given a storage meter with a visible track
    When the page reassigns its track color
    Then the track repaints

  # S6
  Scenario: Continue through a read-only meter by keyboard
    Given a focused link before a meter and a link after it
    When the reader presses Tab
    Then focus reaches the link after the meter

  # S7
  Scenario: Guard the meter vocabulary
    Given a meter specification with an unsupported variant or threshold tone
    When the guarded renderer validates the specification
    Then it refuses the incompatible settings

  # S8
  Scenario: Keep the familiar bar without overrides
    Given a storage meter with no token overrides
    When the reader views the meter
    Then the track keeps its round ends and hairline outline and the fill keeps its round ends

  # S9
  Scenario: Draw a flat bar through component tokens
    Given a storage meter with a visible track
    When the page assigns small radii and a zero edge width to the track and fill tokens
    Then the track shows square ends and no outline and the fill shows the same ends
```

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S7, S8 | |
| Keyboard path | S6 | |
| Assistive-tech outcome | S4 | |
| Form participation | N/A | Read-only measurement. |
| Theming | S5, S9 | |
