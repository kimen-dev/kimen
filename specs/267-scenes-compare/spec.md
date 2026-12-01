# Feature specification for Compare scenes

**Feature branch** `feat/animation-compare`

## Requirements

- Publish six Compare tags and their opt-in catalog entries through the Animation foundation. Use the same closed `spec` input, native controls, player events, captions, labels and locale across all six.
- Required content is authored explicitly. Scene data labels are nonblank and limited to 60 Unicode code points. A source note may be omitted. An unknown field, invalid type or count, invalid enum, or positional mismatch rejects the whole input with all detectable diagnostics. Each step takes one nonblank line of up to 280 code points.
- The stage is 640 × 360 authored units and fits valid long labels within their allocated width and height. The host can skin an individual mark, node or label through its part. Held frames meet 4.5:1 for text and 3:1 for meaningful marks and connectors, including during narrative focus.
- Each authored schedule spans 6–11 seconds and each beat spans 1.6–3 seconds. Reduced motion uses the same cues and exposes each beat's final state.

## Derived from

The shared player follows Process, including `spec` or a trusted direct JSON script in place of separate `data` and `say` attributes, no automatic sample values, inherited locale, the first cue at mount and the existing per-step control behavior. Color derives from scene paint roles, with contrast-preserving dimming as in Process with a 7:1 neutral text floor in enhanced contrast. The reference checks the foundation dim token on focused scenes, clamped to keep marks and text legible. Lowercase `l{i}` and `ta`/`tb` replace uppercase part IDs on Versus and Intersection. Internal marks and connectors are also available as parts.

| Scene | Range and timing | Behavior carried over and departures |
| --- | --- | --- |
| Versus | Exactly two options. 2–6 criteria, respectively 4, 5, 6, 6 and 6 lines. At three criteria the beats start at 0, 1.8, 4.2, 6.6 and 9.0 s and end at 11.0 s. | Keep paired columns, progressive rows and the closing emphasis on two contrasting cells. At five and six rows, share some beats across two criteria to stay within 11 seconds. Compress row spacing and fit text for larger counts. |
| Before and after | Exactly two states of one subject and three lines. Starts 0, 2.4 and 5.2 s, total 7.8 s. | Keep the surrounding page frame, replacement state label and moving, growing subject. Supporting lines move down to make space. The subject uses a fitted label and tokenized corner treatment. The subject remains visible at each cue and uses on-accent ink over the highlighted button. Closing focus uses the foundation contrast floor. The button corner radius stays tied to the mark token while its position and size animate. |
| Ranking | 2–5 rows and four lines. Starts 0, 2.4, 4.6 and 6.8 s, total 8.8 s. Five is the published layout limit. | Keep count-up, value change, reordering and emphasis on the strongest climber. Required `values.before` and `values.after` each supply one nonnegative whole score per row (0–999999). The five-team playback sample explicitly supplies its scores to avoid inventing results. Sort each score order stably using input order for ties. Bar widths animate as geometry and values use the mono token. |
| Slope chart | 2–6 paired rows at two moments and four lines. Starts 0, 2.2, 4.6 and 6.2 s, total 8.4 s. | Keep shared vertical scale, staggered endpoint and line reveals, group focus and a final singled-out comparison. A displayed endpoint consists of a signed or unsigned decimal, optionally followed by a unit, and a label separated by two or more spaces. Left puts the label first and right puts the value first. Use the same case-sensitive unit across all endpoints, or omit it throughout. Up to seven integer digits and eight fractional digits keep every admitted decimal distinguishable on the shared scale. The scale follows the measurement range. Crowded labels separate vertically with leaders, and fitting keeps the full measurement in view. The final focus selects the greatest increase, or the largest absolute change when none increase. Accent and slope direction replace unsupported meaning from negative color alone. |
| Intersection | Exactly two sets as the contract names only `a` and `b`. 2–6 labels per exclusive or shared region and four lines. Starts 0, 2.4, 4.2 and 6.2 s, total 8.4 s. | Keep separating then overlapping circles, lens, shared labels and the named intersection callout. Space extra members vertically and fit the measured SVG text bounds to their own region. When a wider font would clip a short label, try an 85% size before shortening it. Keep the card anchors and cue times. Neutral outlines stay perceptible and the lens uses an accent-soft fill with a strong border. The callout uses the foundation arrow and plain accent text without the captured stroke halo. The solid accent text meets the contrast floor against the unobstructed stage. |
| 2×2 matrix | Exactly four named quadrants in reading order. 2–6 items and four lines. Starts 0, 1.8, 3.8 and 6.0 s, total 8.2 s. | Keep the axes, divider, flight from their intersection and top-left emphasis. Required `placements` supplies one integer per item (0 top left, 1 top right, 2 bottom left, 3 bottom right) so each plotted region comes from the input. Preserve the published positions for the six-item example, and distribute additional items to distinct positions in their quadrant. Use connector ink on the dividers and keep the held labels legible. |

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S7, S8, S9, S10, S13, S14, S15, S16, S19, S20, S21, S22, S25, S26, S27, S28, S31, S32, S33, S34 | |
| Keyboard path | S5, S11, S17, S23, S29, S35 | |
| Assistive-tech outcome | S1, S7, S13, S19, S25, S31 | |
| Form participation | N/A | The six scenes play explanations and have no submitted form value. |
| Theming | S6, S12, S18, S24, S30, S36 | |

## Gherkin

```gherkin
Feature: Compare two states, values or groups with a narrated scene

  # S1
  Scenario: Versus plays each narrated comparison cue
    Given a REST and GraphQL comparison with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Versus"

  # S2
  Scenario: Versus lays out its data at both supported count limits
    Given a REST and GraphQL comparison at the smallest or largest supported count
    When the viewer examines the completed scene
    Then all criterion rows align beneath the same two option names
    And the comparison stays inside the stage

  # S3
  Scenario: Versus reports the errors in a malformed comparison
    Given a REST and GraphQL comparison is playing
    When a comparison has seven criteria, a missing response, and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S4
  Scenario: Versus holds its step ends in reduced motion
    Given a REST and GraphQL comparison with reduced motion enabled
    When the viewer selects each step in turn
    Then the row introduced by each cue is already settled
    And each held frame has its corresponding caption

  # S5
  Scenario: Versus advances from the keyboard
    Given the Next step button is focused in a REST and GraphQL comparison
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S6
  Scenario: Versus responds to a paint override on one part
    Given a REST and GraphQL comparison is paused and the hg part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S7
  Scenario: Before and after plays each narrated comparison cue
    Given the before and after states of a Buy button with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Before and after"

  # S8
  Scenario: Before and after lays out its data at both supported count limits
    Given the before and after states of a Buy button at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the same subject label stays visible on the button inside the same layout
    And the comparison stays inside the stage

  # S9
  Scenario: Before and after reports the errors in a malformed comparison
    Given the before and after states of a Buy button is playing
    When an input supplies a third state, a blank subject, and two captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S10
  Scenario: Before and after holds its step ends in reduced motion
    Given the before and after states of a Buy button with reduced motion enabled
    When the viewer selects each step in turn
    Then the button and its label have already reached their final size and position for each cue
    And each held frame has its corresponding caption

  # S11
  Scenario: Before and after advances from the keyboard
    Given the Next step button is focused in the before and after states of a Buy button
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S12
  Scenario: Before and after responds to a paint override on one part
    Given the before and after states of a Buy button is paused and the ta part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S13
  Scenario: Ranking plays each narrated comparison cue
    Given a scoreboard with North and South with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Ranking"

  # S14
  Scenario: Ranking lays out its data at both supported count limits
    Given a scoreboard with North and South at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the bars and scores agree and the final rows are sorted, with ties in starting order
    And the comparison stays inside the stage

  # S15
  Scenario: Ranking reports the errors in a malformed comparison
    Given a scoreboard with North and South is playing
    When a set of scores has a negative value, an unmatched list length, and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S16
  Scenario: Ranking holds its step ends in reduced motion
    Given a scoreboard with North and South with reduced motion enabled
    When the viewer selects each step in turn
    Then the updated scores and reordered rows appear as held states
    And each held frame has its corresponding caption

  # S17
  Scenario: Ranking advances from the keyboard
    Given the Next step button is focused in a scoreboard with North and South
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S18
  Scenario: Ranking responds to a paint override on one part
    Given a scoreboard with North and South is paused and the b0 part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S19
  Scenario: Slope chart plays each narrated comparison cue
    Given the load times of two moments with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Slope chart"

  # S20
  Scenario: Slope chart lays out its data at both supported count limits
    Given the load times of two moments at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the plotted measurements remain readable and linked to their endpoints on one scale
    And the comparison stays inside the stage

  # S21
  Scenario: Slope chart reports the errors in a malformed comparison
    Given the load times of two moments is playing
    When a comparison with seven rows, unsupported precision, inconsistent units and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S22
  Scenario: Slope chart holds its step ends in reduced motion
    Given the load times of two moments with reduced motion enabled
    When the viewer selects each step in turn
    Then the left endpoints, connected pairs and emphasized comparison appear as held states
    And each held frame has its corresponding caption

  # S23
  Scenario: Slope chart advances from the keyboard
    Given the Next step button is focused in the load times of two moments
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S24
  Scenario: Slope chart responds to a paint override on one part
    Given the load times of two moments is paused and the hl part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S25
  Scenario: Intersection plays each narrated comparison cue
    Given a diagram of the overlap between design and code with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Intersection"

  # S26
  Scenario: Intersection lays out its data at both supported count limits
    Given a diagram of the overlap between design and code at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the labels fit in their respective exclusive or shared regions
    And the comparison stays inside the stage

  # S27
  Scenario: Intersection reports the errors in a malformed comparison
    Given a diagram of the overlap between design and code is playing
    When an intersection contains a third set, one exclusive item, and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S28
  Scenario: Intersection holds its step ends in reduced motion
    Given a diagram of the overlap between design and code with reduced motion enabled
    When the viewer selects each step in turn
    Then the sets and shared items are already in their held positions for each cue
    And each held frame has its corresponding caption

  # S29
  Scenario: Intersection advances from the keyboard
    Given the Next step button is focused in a diagram of the overlap between design and code
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S30
  Scenario: Intersection responds to a paint override on one part
    Given a diagram of the overlap between design and code is paused and the ta part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S31
  Scenario: 2×2 matrix plays each narrated comparison cue
    Given an effort and impact matrix with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "2×2 matrix"

  # S32
  Scenario: 2×2 matrix lays out its data at both supported count limits
    Given an effort and impact matrix at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the four quadrants stay distinct and every item lands in its assigned quadrant
    And the comparison stays inside the stage

  # S33
  Scenario: 2×2 matrix reports the errors in a malformed comparison
    Given an effort and impact matrix is playing
    When a matrix contains three quadrant names, an out-of-range placement, and unmatched placement and item counts is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S34
  Scenario: 2×2 matrix holds its step ends in reduced motion
    Given an effort and impact matrix with reduced motion enabled
    When the viewer selects each step in turn
    Then the points are already at their destinations as soon as the placement cue starts
    And each held frame has its corresponding caption

  # S35
  Scenario: 2×2 matrix advances from the keyboard
    Given the Next step button is focused in an effort and impact matrix
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S36
  Scenario: 2×2 matrix responds to a paint override on one part
    Given an effort and impact matrix is paused and the q0 part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color
```
