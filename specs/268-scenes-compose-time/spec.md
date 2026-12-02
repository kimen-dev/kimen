# Compose and time scenes

Six scenes add narrated compositions, changes, events and transitions to
`@kimen/animation`. Each tag accepts the foundation’s closed `type`, `data`
and `say` specification. One nonblank caption per cue appears on the player,
and the stage holds each completed cue when motion is reduced.

## Derived from

The cards and their matching prototype builders define the reference
composition, paint roles and cue order. Animation rules sections 2 and 6–8
govern scene choice, timing and accessibility. The foundation supplies the
stage, contrast-aware focus, fitting and playback API.

| Scene | Counts and data contract | Reference behavior and deviations |
| --- | --- | --- |
| Part and whole | Two to five parts. Two make a split and the scene-choice rule asks authors to consolidate beyond five. Required `parts[].label`, `parts[].share`, `total`, `check`. Optional `note`. Positive decimal percentages sum to 100. | Keeps the whole, split, second-share emphasis and reunion. Derives widths from shares and spread from count. A very narrow segment uses external labels and a leader. The label above the ten percent segment shows “Images” in full. A positive share below two stage units gets a two-unit mark, borrowing that width from the largest share to preserve the overall length. The fifth uses the neutral ramp again. Emphasis goes to the label while the segment keeps its series paint and the percentage keeps on-ink contrast. |
| Waterfall | Three to six bars, including two totals and at least one signed change. Requires `bars[].label`, `bars[].value`. Optional `note`. End total equals the start plus the signed changes. | Keeps floating deltas, signed status, connectors and final accent. Derives the axis and heights from running totals, preserving the reference scale when the extents match. Moves the third cue from 3.2 to 3.4 s and fourth from 4.6 to 5.0 s to reach the 1.6 s floor. A zero value has a visible line at its level. A nonzero change below two stage units gets a two-unit bar. Connectors stay on the exact running levels and totals still reach zero. |
| Timeline | Two to six ticks and two to six events, ordered by strictly increasing integer year within either list. Requires `ticks[]`, `era`, `events[].year`, `events[].label`. | Keeps the linear axis, alternating milestone lanes, travelling playhead and era band. Derives positions from the years with room at the right and starts the band at the penultimate event. Fits crowded date labels into disjoint lanes. A displaced tick label has a leader anchored to its year. A short era band keeps its date and moves the label below the band with a leader. Lowercase `date{i}`, `event{i}` and `era-t` replace mixed-case part IDs. The playhead holds the accent. Neutral series paint and on-ink text bring the era band above the contrast floors. Its entrance finishes before the next cue. |
| Trend | One illustration with twelve plotted points, one event and one reference comparison. Requires `x`, `y`, `event`, `gap`. Optional `note`. The card's fields label a fixed example. | Keeps the single curve and all its authored coordinates. Draws the reference with connector paint and transfers accent from the event to the gap. A long gap label fits within the right margin. |
| Exponential growth | Exactly two growth rules, adding one and doubling, across the fixed days 0–6. Requires `linear`, `compound` and `day` with `{n}`. | Keeps cell coordinates, reveal cadence and counters. Values are computed from the day. The clock substitutes the localized count and refits to its stage slot when part typography changes during a paused frame. One accent identifies the compound side, with the text-safe variant for the counter. Cell parts use lowercase IDs and the unused eighth addition cell is absent. |
| States | Two to six main states and one exit. Requires `states[]`, `events[]`, `exit`, `exitEvent`. Exactly one event per adjacent pair. | Keeps the main row, exits from the first two states, travelling marker and active-state recap. Box widths and exits follow the row. At six states, two transfers share one cue to fit the 11 s limit. The current box keeps the accent while a neutral travelling marker traces the transfer. The accent changes boxes at the transfer cue. Inactive states and the exit use a connector outline that remains visible through the dimmed recap. |

Trend retains its 2.2 s opening stroke so the path tracks the cadence of
the twelve dot reveals. Timeline retains the 1.6 s and 1.8 s playhead moves
at five events so that the playhead follows the original milestone rhythm.
These three operations exceed the 1.4 s primitive limit. Their narration cues
meet the step and scene duration limits.

Reference comparisons ignore rectangular shapes with zero painted area. At
the authored counts, this lets the first Waterfall and Timeline frames
compare the same visible parts before their growing shapes appear. The
States comparison checks the connector outline and active accent explicitly.

Labels use the foundation’s width and height fitting. Required text contains
1–60 characters and cannot be blank. An omitted source note leaves the footer
empty. Percentage and waterfall geometry accepts decimal text with an
ASCII point and digits, a percent suffix for shares, and an explicit
`+`, `−` or `-` for intermediate waterfall bars. Years use digits with an
optional minus. Validation retains the original display text and reports
independent errors by path. The arithmetic, safe integer bounds and calendar order are checked at
runtime. JSON Schema mirrors the numeric text formats, positional Waterfall
signs, state event count and day placeholder. The descriptor declares
quantity rules separately from the foundation’s source-based rules.

The generated player facade uses the foundation API. Authors supply the
specification via `spec` or a direct JSON script. Each tag exposes the shared
stage, caption, controls and timeline parts, plus its declared element
parts. The stage name defaults to the scene name and control labels are
overridable. The scenes add opt-in catalog and A2UI entries and an additive
public API declaration.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S8, S9, S10, S15, S16, S17, S22, S23, S24, S29, S30, S31, S36, S37, S38, S43 | |
| Keyboard path | S6, S13, S20, S27, S34, S41 | |
| Assistive-tech outcome | S4, S7, S11, S14, S18, S21, S25, S28, S32, S35, S39, S42 | |
| Form participation | N/A | Each scene explains data and contributes no form value. |
| Theming | S5, S12, S19, S26, S33, S40 | |

## Behavior contract

```gherkin
Feature: Compose and time scenes explain quantities and change
  Narration follows each scene’s data-driven illustration and its steps.

  # S1
  Scenario: Part and whole plays the explanation with its narration
    Given a Part and whole scene with a 40%, 35%, 15%, 10% split
    When the viewer plays the scene
    Then the split bar separates and joins again with all four narration lines

  # S2
  Scenario: Part and whole fits the supported geometry on stage
    Given a Part and whole scene with two and five positive shares
    When the viewer reaches the final step
    Then each share takes its proportion of the bar and its label fits on stage

  # S3
  Scenario: Part and whole reports every invalid field and clears the explanation
    Given a visible Part and whole scene
    When its specification is replaced by one with one malformed share, a sum below 100%, and a missing caption
    Then all errors are listed and the explanation is cleared

  # S4
  Scenario: Part and whole holds completed frames in reduced motion
    Given a Part and whole scene with reduced motion enabled
    When the viewer selects each step
    Then the split and rejoined widths match their completed frames

  # S5
  Scenario: Part and whole restyles a single element through a part
    Given a Part and whole scene with its first step complete
    When the viewer’s theme restyles part "w"
    Then that element repaints and the other marks keep their paint

  # S6
  Scenario: Part and whole advances with the keyboard
    Given a Part and whole scene with focus on Next step
    When the viewer presses Space
    Then the second caption appears and Next step retains visible focus

  # S7
  Scenario: Part and whole provides the scene name and current narration
    Given a Part and whole scene with captions and controls
    When the viewer advances a step
    Then the image is named "Part and whole" and the new caption is announced politely

  # S8
  Scenario: Waterfall plays the explanation with its narration
    Given a Waterfall scene with a start total, four signed changes, and an end total
    When the viewer plays the scene
    Then the signed contributions and end total appear with their five narration lines

  # S9
  Scenario: Waterfall fits the supported geometry on stage
    Given a Waterfall scene with three and six bars with matching totals
    When the viewer reaches the final step
    Then step bars float between the correct running levels and both totals meet the zero axis

  # S10
  Scenario: Waterfall reports every invalid field and clears the explanation
    Given a visible Waterfall scene
    When its specification is replaced by one with an unsigned change, an inconsistent end total, and a missing caption
    Then all errors are listed and the explanation is cleared

  # S11
  Scenario: Waterfall holds completed frames in reduced motion
    Given a Waterfall scene with reduced motion enabled
    When the viewer selects each step
    Then every revealed contribution has its final height and position

  # S12
  Scenario: Waterfall restyles a single element through a part
    Given a Waterfall scene with its first step complete
    When the viewer’s theme restyles part "b0"
    Then that element repaints and the other marks keep their paint

  # S13
  Scenario: Waterfall advances with the keyboard
    Given a Waterfall scene with focus on Next step
    When the viewer presses Space
    Then the second caption appears and Next step retains visible focus

  # S14
  Scenario: Waterfall provides the scene name and current narration
    Given a Waterfall scene with captions and controls
    When the viewer advances a step
    Then the image is named "Waterfall" and the new caption is announced politely

  # S15
  Scenario: Timeline plays the explanation with its narration
    Given a Timeline scene with five dated milestones from 1991 to 2014
    When the viewer plays the scene
    Then the playhead, era band and milestones appear with the four narration lines

  # S16
  Scenario: Timeline fits the supported geometry on stage
    Given a Timeline scene with two and six events and between two and six axis ticks
    When the viewer reaches the final step
    Then marks are positioned by date and their labels fit on stage

  # S17
  Scenario: Timeline reports every invalid field and clears the explanation
    Given a visible Timeline scene
    When its specification is replaced by one with an invalid year, descending event years, and a missing caption
    Then all errors are listed and the explanation is cleared

  # S18
  Scenario: Timeline holds completed frames in reduced motion
    Given a Timeline scene with reduced motion enabled
    When the viewer selects each step
    Then the playhead and milestone marks hold at their completed positions

  # S19
  Scenario: Timeline restyles a single element through a part
    Given a Timeline scene with its first step complete
    When the viewer’s theme restyles part "ax"
    Then that element repaints and the other marks keep their paint

  # S20
  Scenario: Timeline advances with the keyboard
    Given a Timeline scene with focus on Next step
    When the viewer presses Space
    Then the second caption appears and Next step retains visible focus

  # S21
  Scenario: Timeline provides the scene name and current narration
    Given a Timeline scene with captions and controls
    When the viewer advances a step
    Then the image is named "Timeline" and the new caption is announced politely

  # S22
  Scenario: Trend plays the explanation with its narration
    Given a Trend scene with a time axis, value axis, change label, and gap label
    When the viewer plays the scene
    Then a rising series, event, reference and gap appear with the four narration lines

  # S23
  Scenario: Trend fits the supported geometry on stage
    Given a Trend scene with the single illustrated series and the longest supported labels
    When the viewer reaches the final step
    Then all twelve points and the end gap fit inside the stage

  # S24
  Scenario: Trend reports every invalid field and clears the explanation
    Given a visible Trend scene
    When its specification is replaced by one with an overlong axis label, an unknown field, and a missing caption
    Then all errors are listed and the explanation is cleared

  # S25
  Scenario: Trend holds completed frames in reduced motion
    Given a Trend scene with reduced motion enabled
    When the viewer selects each step
    Then the curve, reference and gap hold at their completed lengths

  # S26
  Scenario: Trend restyles a single element through a part
    Given a Trend scene with its first step complete
    When the viewer’s theme restyles part "ax"
    Then that element repaints and the other marks keep their paint

  # S27
  Scenario: Trend advances with the keyboard
    Given a Trend scene with focus on Next step
    When the viewer presses Space
    Then the second caption appears and Next step retains visible focus

  # S28
  Scenario: Trend provides the scene name and current narration
    Given a Trend scene with captions and controls
    When the viewer advances a step
    Then the image is named "Trend" and the new caption is announced politely

  # S29
  Scenario: Exponential growth plays the explanation with its narration
    Given a Exponential growth scene with two growth labels and the clock format "Day {n}"
    When the viewer plays the scene
    Then the grids and counters grow through day six with the four narration lines

  # S30
  Scenario: Exponential growth fits the supported geometry on stage
    Given a Exponential growth scene with the two fixed growth sides and the longest supported labels
    When the viewer reaches the final step
    Then the final grids contain seven and sixty-four visible cells and the clock fits

  # S31
  Scenario: Exponential growth reports every invalid field and clears the explanation
    Given a visible Exponential growth scene
    When its specification is replaced by one with a clock format without {n}, a nontext label, and a missing caption
    Then all errors are listed and the explanation is cleared

  # S32
  Scenario: Exponential growth holds completed frames in reduced motion
    Given a Exponential growth scene with reduced motion enabled
    When the viewer selects each step
    Then both counters and visible cell counts match each completed day

  # S33
  Scenario: Exponential growth restyles a single element through a part
    Given a Exponential growth scene with its first step complete
    When the viewer’s theme restyles part "l0"
    Then that element repaints and the other marks keep their paint

  # S34
  Scenario: Exponential growth advances with the keyboard
    Given a Exponential growth scene with focus on Next step
    When the viewer presses Space
    Then the second caption appears and Next step retains visible focus

  # S35
  Scenario: Exponential growth provides the scene name and current narration
    Given a Exponential growth scene with captions and controls
    When the viewer advances a step
    Then the image is named "Exponential growth" and the new caption is announced politely

  # S36
  Scenario: States plays the explanation with its narration
    Given a States scene with four named states, three events, and a named exit
    When the viewer plays the scene
    Then the active state advances through the named transitions with the five narration lines

  # S37
  Scenario: States fits the supported geometry on stage
    Given a States scene with two and six main states with one exit
    When the viewer reaches the final step
    Then there is one arrow per transition and exactly one active state at each step end

  # S38
  Scenario: States reports every invalid field and clears the explanation
    Given a visible States scene
    When its specification is replaced by one with too few states, too many transition events for those states, and a missing caption
    Then all errors are listed and the explanation is cleared

  # S39
  Scenario: States holds completed frames in reduced motion
    Given a States scene with reduced motion enabled
    When the viewer selects each step
    Then the active state and transition path hold at their completed states

  # S40
  Scenario: States restyles a single element through a part
    Given a States scene with its first step complete
    When the viewer’s theme restyles part "s0"
    Then that element repaints and the other marks keep their paint

  # S41
  Scenario: States advances with the keyboard
    Given a States scene with focus on Next step
    When the viewer presses Space
    Then the second caption appears and Next step retains visible focus

  # S42
  Scenario: States provides the scene name and current narration
    Given a States scene with captions and controls
    When the viewer advances a step
    Then the image is named "States" and the new caption is announced politely

  # S43
  Scenario: The Part and whole example shows the complete Images label
    Given the published Part and whole example with a ten percent Images share
    When the chart splits into its shares
    Then the label above the ten percent segment reads "Images" in full
```
