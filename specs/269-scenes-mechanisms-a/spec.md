# 269 — Mechanisms (flows) scenes

Add five additive entries to the Animation package and the guarded catalog.
Each scene follows the foundation player contract, takes closed JSON data and
one authored narration line per cue, and renders into a 640 × 360 viewBox.

## Data and timing

Required text is nonblank and limited to 60 Unicode characters. Actor notes
and source notes are optional. No scene borrows sample content when input is
missing. Captions follow the foundation's validation and localization rules.
Times below are in seconds at tempo 1. Two is the smallest count that
shows a change or an ordering. Six is the largest general list count for
the 640 × 360 viewBox. Exchange uses the card's narrower range for actors.

| Scene | Counts and semantic rules | Cues |
| --- | --- | --- |
| Flow | 2–6 yes steps. One start, one decision, one correction, and both branch labels. | Four beats at every count. Starts 0, 2.2, 4, 6.6; ends 9.4. |
| Cycle | 2–6 clockwise stages. Final metric in percent points from 0 to 100 and a lap template containing `{n}` | Four beats at every count. Starts 0, 2.2, 5.2, 8.2; ends 10. |
| Exchange | 2–3 actors as defined by the card, and 2–6 ordered message labels. Three lifelines keep the fixed routing readable. Use Network for more actors. | Setup plus one beat per message, except six messages share their last beat. The three-message profile starts 0, 2.2, 4.4, 6.4 and ends 8.8. |
| Cause and Effect | 2–6 causes. One fewer link than causes, each `+` or `−`. A loop mark of `R` or `B`, with authored feedback and loop labels. | Four beats at every count. Starts 0, 2.2, 5, 7.4; ends 10.4. |
| Funnel | 2–6 stages with nonnegative, non-increasing counts and one fewer authored drop label than stages. | One cue per stage and a closing cue. At six, the last two stages share a cue. The four-stage profile starts 0, 1.8, 3.6, 5.4, 7.2 and ends 9.2. |

## Derived from

The Process foundation supplies the stage and controls. The stage takes the
Card surface and outline, controls take Button and Icon Button roles, and
the timeline uses Progress and Indicator roles. Node, text, connector and
mark roles follow the shared Animation tokens.

- **Flow with decisions** keeps the branch, correction loop, transfer marker,
  and four narration beats. The two-step yes route keeps the card's coordinates;
  wider routes divide the space into narrower nodes, with a second row for
  the longest routes. Static branch labels fit within a bounded local region.
  The decision's accent clears when the no branch takes focus. Held dimming
  stops at the contrast floor. The travelling marker stays at full opacity
  while the retry route is in focus. The 1.7-second retry and 1.6-second accepted
  travel are exceptions to the 1.4-second primitive limit. They keep each
  route continuous and aligned with its narration cue. The decision outline
  thickens while highlighted, matching the card's other nodes.
- **Cycle** keeps the clockwise ring, two laps and closing metric accent.
  Ring geometry is count-aware, with more vertical clearance for dense rings.
  The metric counts from the final value minus 15 to minus 6 and then to the
  final value, clamped to zero. This preserves the example's 72 → 81 → 87.
  The two 2.6-second laps exceed the primitive limit to keep each marker
  aligned with the stage accents for one uninterrupted circuit. Fractional
  metrics retain the supplied decimal digits at the hold.
- **Exchange** keeps three card routes: middle to right, left to right, and
  right to middle. Additional messages repeat that routing pattern. With two
  actors, messages alternate from left to right and back. The authored data
  remains message labels, so use a different scene for arbitrary routes. Long
  message text fits between lifelines. For a six-message exchange, the last
  two transfers follow one narration cue in quick succession. The card's
  three-message profile retains its 0.4-second message fades. The Stage
  fills each arrowhead from its stroke throughout a fade, so the two
  transition frames use a blended head where the card switches discretely.
  Labels with a tight height budget shrink before wrapping at enlarged scales.
- **Cause and Effect** keeps the forward signed links and feedback from the
  last cause toward the chain. For two causes the feedback returns to the
  first, and for three or more to the second. The last cue moves from 6.6 to
  7.4 seconds to keep every beat at or below 3 seconds. The feedback mark
  parts are `r` and `rt-label` to meet the foundation's lowercase and
  unique part IDs. Five smaller markers travel in staggered passes and clear
  by the final hold. The feedback accent replaces the final cause's accent.
- **Funnel** keeps the descent, proportional widths, count-ups and drop
  labels. It highlights the largest absolute loss, resolving ties at the
  first drop. The closing frame adds a bracket at the right edge between
  the two affected rows, giving the accent a visible shape in forced colours.
  The image description names both authored stages and the authored drop.
  Fractional counts keep their supplied decimal digits. A minimum visible
  mark remains for very small counts as in
  the card. Six stages share the last reveal beat to preserve the closing
  summary and total running time.

All five inherit the foundation's `spec` input, labeling props, events and
methods. Extra drawable elements have stable parts. Accent moves with the
current beat, and held focus uses the foundation's paint contrast floor.

The held-frame comparison uses drawing order, transform matrices, shape
geometry, typography and paint. A polygon expresses the same Flow diamond
vertices as the card's path. During Flow's retry, the inactive path and
labels use a contrast-clamped opacity and the decision has cleared its
accent. Cause and Effect uses the neutral final-cause paint and clears the
five travelling particles at the final hold. Exchange's two transitioning
arrowheads follow the line's blend. Funnel adds the closing loss bracket
described above. The comparator checks these specific exceptions alongside
the captured geometry and typography.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1–S3, S7–S9, S13–S15, S19–S21, S25–S27 | |
| Keyboard path | S5, S11, S17, S23, S29 | |
| Assistive-tech outcome | S1, S4, S7, S10, S13, S16, S19, S22, S25, S28 | |
| Form participation | N/A | The scenes present explanations and contribute no form value. |
| Theming | S6, S12, S18, S24, S30 | |

## Behavior contract

```gherkin
Feature: Explain mechanisms with narrated scenes

  # S1
  Scenario: Flow plays each narration line in order
    Given a valid yes/no decision with a return path
    When the viewer plays the scene
    Then each authored step displays and announces its corresponding caption

  # S2
  Scenario: Flow lays out its count boundaries
    Given valid data with two and six yes steps
    When the viewer reaches the final frame
    Then the stage shows two or six yes nodes without clipping the return path

  # S3
  Scenario: Flow rejects invalid data
    Given an out-of-range yes list, an invalid branch label and the wrong number of captions
    When the scene receives the specification
    Then it reports every validation issue and withholds the stage

  # S4
  Scenario: Flow shows held frames in reduced motion
    Given a valid yes/no decision with a return path and reduced motion
    When the viewer selects a step
    Then the stage shows its end state without travel

  # S5
  Scenario: Flow supports keyboard step navigation
    Given a valid yes/no decision with a return path
    When the viewer activates the next step from the keyboard
    Then the named control advances the caption and keeps keyboard focus

  # S6
  Scenario: Flow allows a local part override
    Given a valid yes/no decision with a return path
    When the page overrides the o part
    Then only the targeted part uses the new paint

  # S7
  Scenario: Cycle plays each narration line in order
    Given a valid ring with a final metric and lap format
    When the viewer plays the scene
    Then each authored step displays and announces its corresponding caption

  # S8
  Scenario: Cycle lays out its count boundaries
    Given valid data with two and six stages
    When the viewer reaches the final frame
    Then the stage shows the stages clockwise from the top with room for the metric

  # S9
  Scenario: Cycle rejects invalid data
    Given an out-of-range stage list, an invalid metric and a lap format without its number placeholder
    When the scene receives the specification
    Then it reports every validation issue and withholds the stage

  # S10
  Scenario: Cycle shows held frames in reduced motion
    Given a valid ring with a final metric and lap format and reduced motion
    When the viewer selects a step
    Then the stage shows its end state without travel

  # S11
  Scenario: Cycle supports keyboard step navigation
    Given a valid ring with a final metric and lap format
    When the viewer activates the next step from the keyboard
    Then the named control advances the caption and keeps keyboard focus

  # S12
  Scenario: Cycle allows a local part override
    Given a valid ring with a final metric and lap format
    When the page overrides the n0 part
    Then only the targeted part uses the new paint

  # S13
  Scenario: Exchange plays each narration line in order
    Given a valid exchange between actors
    When the viewer plays the scene
    Then each authored step displays and announces its corresponding caption

  # S14
  Scenario: Exchange lays out its count boundaries
    Given valid data with two actors and two messages or three actors and six messages
    When the viewer reaches the final frame
    Then the stage shows one lifeline per actor and one ordered row per message

  # S15
  Scenario: Exchange rejects invalid data
    Given out-of-range actor and message lists and invalid actor or message labels
    When the scene receives the specification
    Then it reports every validation issue and withholds the stage

  # S16
  Scenario: Exchange shows held frames in reduced motion
    Given a valid exchange between actors and reduced motion
    When the viewer selects a step
    Then the stage shows its end state without travel

  # S17
  Scenario: Exchange supports keyboard step navigation
    Given a valid exchange between actors
    When the viewer activates the next step from the keyboard
    Then the named control advances the caption and keeps keyboard focus

  # S18
  Scenario: Exchange allows a local part override
    Given a valid exchange between actors
    When the page overrides the a0 part
    Then only the targeted part uses the new paint

  # S19
  Scenario: Cause and Effect plays each narration line in order
    Given a valid signed causal chain with feedback
    When the viewer plays the scene
    Then each authored step displays and announces its corresponding caption

  # S20
  Scenario: Cause and Effect lays out its count boundaries
    Given valid data with two and six causes
    When the viewer reaches the final frame
    Then the stage shows one signed link per adjacent pair and a feedback route back into the chain

  # S21
  Scenario: Cause and Effect rejects invalid data
    Given an out-of-range cause list, a mismatched link list, an invalid sign and an invalid loop mark
    When the scene receives the specification
    Then it reports every validation issue and withholds the stage

  # S22
  Scenario: Cause and Effect shows held frames in reduced motion
    Given a valid signed causal chain with feedback and reduced motion
    When the viewer selects a step
    Then the stage shows its end state without travel

  # S23
  Scenario: Cause and Effect supports keyboard step navigation
    Given a valid signed causal chain with feedback
    When the viewer activates the next step from the keyboard
    Then the named control advances the caption and keeps keyboard focus

  # S24
  Scenario: Cause and Effect allows a local part override
    Given a valid signed causal chain with feedback
    When the page overrides the n0 part
    Then only the targeted part uses the new paint

  # S25
  Scenario: Funnel plays each narration line in order
    Given a valid funnel with counts and drop labels
    When the viewer plays the scene
    Then each authored step displays and announces its corresponding caption

  # S26
  Scenario: Funnel lays out its count boundaries
    Given valid data with two and six stages
    When the viewer reaches the final frame
    Then the stage shows proportional bars with their values and marks and describes the largest loss

  # S27
  Scenario: Funnel rejects invalid data
    Given out-of-range stages, invalid or increasing counts and a mismatched drop list
    When the scene receives the specification
    Then it reports every validation issue and withholds the stage

  # S28
  Scenario: Funnel shows held frames in reduced motion
    Given a valid funnel with counts and drop labels and reduced motion
    When the viewer selects a step
    Then the stage shows its end state without travel

  # S29
  Scenario: Funnel supports keyboard step navigation
    Given a valid funnel with counts and drop labels
    When the viewer activates the next step from the keyboard
    Then the named control advances the caption and keeps keyboard focus

  # S30
  Scenario: Funnel allows a local part override
    Given a valid funnel with counts and drop labels
    When the page overrides the b0 part
    Then only the targeted part uses the new paint
```
