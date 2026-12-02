# 271 · Ideas and language scenes

Seven individually registered entries in `@kimen/animation` explain an idea, term,
analogy, question, misconception, rule or recap. They use the player and guarded
spec envelope from 264. Each scene opts into the neutral catalog and A2UI projection.

## Content and timing

| Scene | Count and reason | Cue starts and duration at the card count |
| --- | --- | --- |
| Key phrase | One phrase, one zero-based word index and optional source. A single idea is the point of the scene. The index must select an actual word in the scene locale. | 0, 2.6, 4.6 → 6.8 s |
| Term | Exactly two definition lines, as the card specifies. Two to six examples and the same number of point labels in matching order. The first two points form the near pair. The source note can be omitted. | 0, 1.6, 4.2, 6.4 → 8.8 s |
| Analogy | Two to six mappings with two headers, two labels per mapping and an optional note. Both columns take their row count from the pairs. | 0, 2, 4.4, 6.6 → 9.4 s |
| Question and answer | Exactly two authored lines on each face, as the card specifies. The thinking prompt accompanies the timer. | 0, 2, 4.8 → 7.4 s |
| Myth and fact | Exactly two authored lines per claim, as the card specifies. Caller supplies both status labels. | 0, 2.4, 4.2 → 7.2 s |
| Ladder of abstraction | Exactly three levels, as the card specifies. The exception returns to the concrete rung and has its own caption. | 0, 2.2, 4.6, 6.6 → 9 s |
| Checklist and summary | Two to six items beneath one heading. | 0, 1.6, 3.2, 4.8, 6.4 → 8.4 s |

Each text field allows up to 60 Unicode code points. Required text contains
visible content and optional blank supporting text is omitted. Each cue has one
caller-supplied narration line. Closed field declarations reject unknown fields
and collect independent errors before rendering. These cards define no enums.
Term's list equality is enforced at runtime and in the catalog schema. Key
Phrase exposes absolute keyword bounds of 0–59 in the schema. Its actual
word-index relation is runtime-only and appears in schema guidance.
The two-item list scenes have three two-second beats. Analogy and Checklist at
six items pair the final two items in one caption and stagger their emphasis,
keeping all six beats within 11 seconds.

## Derived from

The stage, cards and caption follow ki-card's surface and type hierarchy.
Connectors and marks use ki-diagram and ki-chart roles. The shared player
retains ki-icon-button, ki-button and ki-slider control behavior, and ki-alert
error feedback. The public envelope is `spec` or the nested JSON child, rather
than independent content props with implicit sample defaults. Labels and the
stage name are overridable on the shared facade. Examples supply all content.

| Scene | Behavior kept | Adjustments and reasons |
| --- | --- | --- |
| Key phrase | Write the phrase with the voice, underline one word and keep it marked while the source enters. | Locale-aware segmentation and a measured underline target the selected word. Single-line fitting keeps the complete phrase and its selected word visible. Expose the underline as a part. |
| Term | Introduce the term, write its definition, list examples and reveal a near pair in a plot. | Start the definition at 1.6 s for the minimum beat. Match list lengths and fit extra rows and points around the first pair. Give the last two point labels separate horizontal regions at six examples. Use the same four narrative beats for every example count. Keep the plot labels and near cue in text roles. |
| Analogy | Show both columns, activate each link with its pair and finish by moving two markers toward the preceding row. | Resize rows for the data and fit their notes. Use lower-case box parts. Expose links and markers as parts and use the connector stroke for resting links. |
| Question and answer | Display the question, grow a thinking indicator, and flip to the answer. | Fit both lines on each face. Start the exit with the answer beat and complete the indicator before that beat so a reduced-motion viewer sees the full thinking frame. |
| Myth and fact | Introduce the belief, strike it through and reveal the correction with its status tag. | Dim the rejected claim only within the active text contrast floor, including 7:1 for neutral text in more-contrast mode. Revert the old tag to neutral when the correction takes focus. Keep the strike as a visible cue. |
| Ladder of abstraction | Climb from one case through a set of bars to the threshold, then return to the labeled exception. | Draw neutral illustrative bars from trusted geometry. Use contrast-safe dimming to leave the exception bar prominent in the threshold beat. Keep wide threshold text right of that bar and return the threshold to neutral when the exception appears. The callout uses the shared arrowhead. Expose its connector and the marks as parts. |
| Checklist and summary | Reveal one entry at a time and draw its tick. | Resize row spacing for the data. Keep earlier copy at full opacity and return previous ticks to the connector role to reserve the accent for the current entry. |

The card's three Term examples keep their 350 ms stagger so each example lands
as a separate comparison. Other counts use a 150 ms stagger. Question and
answer keeps the 2.5 s timer as a continuous measure of the thinking interval.
Myth and fact reveals the two correction lines half a second apart to give
each line its own read. These cues preserve the card's pacing while the beat
and scene lengths stay within the timing rules.

The supported count variants fit copy in width and height at 640 × 360.
Single-line fitting measures the part's effective typography, including letter
spacing. Theme changes reapply contrast to the paused frame. Essential graphics keep the foundation's
3:1 floor in every mode. Enhanced neutral text keeps its 7:1 floor. The
reference comparison checks painted parts, text, transforms, geometry, visibility,
emphasis, completed strokes and clipping at every cue end. It allows shared
type sizes, box-label baselines and corner radii, and compares measured
underlines and strikes to their rendered text. Key Phrase paints the underline
before the closing source, preserving the card's drawing order. The opacity and
role changes above use the package's token palette. The final Myth strike and
the Ladder threshold use neutral connectors, while the Ladder callout uses a
filled shared arrowhead and removes the text halo. Analogy records paint by
paired row and the Myth status tag is registered ahead of statement text.
These differences in drawing order affect separate regions of the stage.
Graphics use shared token roles for paint and stroke, with the shared node radius for cards and the mark radius for bars. Authored corner variations resolve to those two roles.
Reduced motion samples the end of each authored beat.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1–S4, S7–S10, S13–S16, S19–S22, S25–S28, S31–S34, S37–S40 | |
| Keyboard path | S5, S11, S17, S23, S29, S35, S41 | |
| Assistive-tech outcome | S5, S11, S17, S23, S29, S35, S41 | |
| Form participation | N/A | All seven scenes present explanations and contribute no form values. |
| Theming | S6, S12, S18, S24, S30, S36, S42 | |

## Gherkin

```gherkin
Feature: Kimen Animation explains ideas and language
  Viewers follow the supplied narration while scenes reveal an idea, meaning or recap.

  # S1
  Scenario: Key phrase plays each beat with its narration
    Given the phrase “The app never sees your password” with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows the phrase, its underlined word and the source in order
    And the caption follows the current beat

  # S2
  Scenario: Key phrase fits the supported content
    Given one phrase and source at the 60-character limit
    When the viewer reviews the explanation
    Then the selected word, source and underline fit the stage

  # S3
  Scenario: Key phrase rejects an invalid explanation
    Given a phrase with an out-of-range word index, an unknown field and too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S4
  Scenario: Key phrase shows the end of each beat with reduced motion
    Given the phrase “The app never sees your password” with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S5
  Scenario: Key phrase supports keyboard navigation and announces the current beat
    Given the named stage for the phrase “The app never sees your password” with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S6
  Scenario: Key phrase exposes the ph part for theming
    Given the phrase “The app never sees your password” with a theme override on one element
    When the viewer displays the affected beat
    Then the phrase ink uses the override

  # S7
  Scenario: Term plays each beat with its narration
    Given the term “Embedding” with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows the term, definition, examples and picture in order
    And the caption follows the current beat

  # S8
  Scenario: Term fits the supported content
    Given two or six matched examples and point labels
    When the viewer reviews the explanation
    Then every example and point label fits the stage

  # S9
  Scenario: Term rejects an invalid explanation
    Given an incomplete two-line definition, three examples and two points, plus too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S10
  Scenario: Term shows the end of each beat with reduced motion
    Given the term “Embedding” with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S11
  Scenario: Term supports keyboard navigation and announces the current beat
    Given the named stage for the term “Embedding” with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S12
  Scenario: Term exposes the t part for theming
    Given the term “Embedding” with a theme override on one element
    When the viewer displays the affected beat
    Then the term ink uses the override

  # S13
  Scenario: Analogy plays each beat with its narration
    Given the database and supermarket analogy with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows both columns, then each matching pair in order
    And the caption follows the current beat

  # S14
  Scenario: Analogy fits the supported content
    Given two or six pairs
    When the viewer reviews the explanation
    Then all rows and their notes fit the stage

  # S15
  Scenario: Analogy rejects an invalid explanation
    Given seven pairs with an invalid first label, an unknown field and too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S16
  Scenario: Analogy shows the end of each beat with reduced motion
    Given the database and supermarket analogy with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S17
  Scenario: Analogy supports keyboard navigation and announces the current beat
    Given the named stage for the database and supermarket analogy with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S18
  Scenario: Analogy exposes the l0 part for theming
    Given the database and supermarket analogy with a theme override on one element
    When the viewer displays the affected beat
    Then the concept-node fill uses the override

  # S19
  Scenario: Question and answer plays each beat with its narration
    Given the kilo of lead and feathers question with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows the question, thinking beat and answer in order
    And the caption follows the current beat

  # S20
  Scenario: Question and answer fits the supported content
    Given two lines on each side with up to 60 characters per line
    When the viewer reviews the explanation
    Then every line fits inside its card

  # S21
  Scenario: Question and answer rejects an invalid explanation
    Given one question line, three answer lines and too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S22
  Scenario: Question and answer shows the end of each beat with reduced motion
    Given the kilo of lead and feathers question with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S23
  Scenario: Question and answer supports keyboard navigation and announces the current beat
    Given the named stage for the kilo of lead and feathers question with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S24
  Scenario: Question and answer exposes the f part for theming
    Given the kilo of lead and feathers question with a theme override on one element
    When the viewer displays the affected beat
    Then the question-card fill uses the override

  # S25
  Scenario: Myth and fact plays each beat with its narration
    Given the component library misconception with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows the myth, its strike-through and the fact in order
    And the caption follows the current beat

  # S26
  Scenario: Myth and fact fits the supported content
    Given two lines for each claim with up to 60 characters per line
    When the viewer reviews the explanation
    Then the tags and both claims fit the stage

  # S27
  Scenario: Myth and fact rejects an invalid explanation
    Given one myth line, three fact lines and too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S28
  Scenario: Myth and fact shows the end of each beat with reduced motion
    Given the component library misconception with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S29
  Scenario: Myth and fact supports keyboard navigation and announces the current beat
    Given the named stage for the component library misconception with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S30
  Scenario: Myth and fact exposes the m part for theming
    Given the component library misconception with a theme override on one element
    When the viewer displays the affected beat
    Then the myth-tag fill uses the override

  # S31
  Scenario: Ladder of abstraction plays each beat with its narration
    Given a request latency example with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows the single case, the collection, the rule and the exception in order
    And the caption follows the current beat

  # S32
  Scenario: Ladder of abstraction fits the supported content
    Given three rung names and case labels of up to 60 characters
    When the viewer reviews the explanation
    Then the rungs and their evidence fit the stage

  # S33
  Scenario: Ladder of abstraction rejects an invalid explanation
    Given two rungs, an invalid threshold label and too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S34
  Scenario: Ladder of abstraction shows the end of each beat with reduced motion
    Given a request latency example with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S35
  Scenario: Ladder of abstraction supports keyboard navigation and announces the current beat
    Given the named stage for a request latency example with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S36
  Scenario: Ladder of abstraction exposes the rt0 part for theming
    Given a request latency example with a theme override on one element
    When the viewer displays the affected beat
    Then the rung-label ink uses the override

  # S37
  Scenario: Checklist and summary plays each beat with its narration
    Given a recap of the scene system with a narration line for each beat
    When the viewer plays the scene
    Then the stage shows the heading and each group of completed items in order
    And the caption follows the current beat

  # S38
  Scenario: Checklist and summary fits the supported content
    Given two or six entries
    When the viewer reviews the explanation
    Then every item and check mark fits the stage

  # S39
  Scenario: Checklist and summary rejects an invalid explanation
    Given seven items with an invalid entry, an unknown field and too few captions
    When the scene receives the explanation
    Then it reports every independent validation issue
    And it renders no stage content

  # S40
  Scenario: Checklist and summary shows the end of each beat with reduced motion
    Given a recap of the scene system with reduced motion
    When the viewer advances through the beats
    Then each beat displays its completed frame with its narration

  # S41
  Scenario: Checklist and summary supports keyboard navigation and announces the current beat
    Given the named stage for a recap of the scene system with its next-step button focused
    When the viewer presses Space
    Then the next beat appears
    And the polite caption announces its narration

  # S42
  Scenario: Checklist and summary exposes the h part for theming
    Given a recap of the scene system with a theme override on one element
    When the viewer displays the affected beat
    Then the heading ink uses the override
```
