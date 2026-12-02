# Feature Specification: Quantities scenes

**Feature branch** `feat/animation-quantities` · **Created** 2026-12-01

## Public contract

Six additive scene types use the Animation player, token and parts contract from spec 264. Integrators supply a closed JSON `spec` with `type`, `data`, and one nonblank `say` line per step. No sample content is implicit. Nonblank data labels take at most 60 Unicode code points. Each scene is eligible for catalog registration. Invalid input reports independently detectable errors and clears the element.

| Scene | Data and count | Narration |
| --- | --- | --- |
| Key figure | A question, finite signed value, unit, 2–6 text factors and exactly one less operator. Operators are supplied text, so identities may use mathematical or localized notation. | Four lines at any count. |
| Unit chart | Two group labels (`marked` and `rest`), integer `total` from 2 to 40 and integer `markedCount` from 1 to 39, strictly below total. The upper bound keeps individual units countable and includes the 40-person example. | Four lines at any count. |
| Scale ladder | 2–6 `rungs` in increasing order with display text `size` and `label`. Optional `illustration` is one of `person`, `house`, `field`, `neighborhood` or `city`. Textual units are authored together with the caption and are not parsed. | One line per rung, with a six-second schedule for two rungs. Each successive rung is one order of magnitude farther out. |
| Aggregate | 2–8 finite `values`, reference-line `label` and a `result` template containing `{n}`. Eight preserves the example and keeps room for all deviations. The calculation is always the arithmetic mean. | Five lines at any count. |
| Distribution | 2–30 `samples` in the closed interval [0,1], integer `binCount` from 2 to 8, 2–6 evenly spaced `axis` tick labels, optional `outlier` and `note`. The last bin includes 1. The 30-dot cap preserves the example and keeps the falling and stacked dots legible. The eight-bin cap leaves room between stacks. | Four lines at any count. |
| Relationship | 2–10 `points` plus one `outlierPoint`, all with `x` and `y` in [0,1], a common signed `shift` in [−1,1] along the vertical scale, axis titles `x` and `y`, optional `outlier` and `note`. The cap preserves the ten baseline points of the example while leaving space for the trend and callout. | Four lines at any count. |

Schema and runtime enforce the marked-count rule. The runtime reports code `marked-count` and message `must be less than data.total`. The operator count is checked both in schema and at runtime. The optional scale illustration enum is checked in both. All other geometry constraints are field-level schema constraints. Author equally spaced ticks covering the normalized extent of the measurements. The shape, position and mark count come from the supplied data. Every step lasts 1.6–3 authored seconds and each scene lasts 6–11 authored seconds before the shared hold.

## Derived from

| Scene | Kept | Production decisions and reason |
| --- | --- | --- |
| Key figure | Question, display-number count, factor cards and closing emphasis. Original four cue times and the three-factor positions. | One fewer operator than factors, fitted into bounded factor lanes. Signed and fractional numbers are formatted with the active locale. The card’s 1.8-second count intentionally exceeds the 1.4-second primitive guideline to retain the authored reveal and unit overlap. |
| Unit chart | Equal people, staggered entrance, a marked subset, regrouping and two labels in the original four beats. | `total` and `markedCount` explicitly define the picture. The marked people are distributed evenly before regrouping. Alternate counts reflow and keep both groups visible. The same accent identifies the marked group and its label. A temporary connector-ink contour around each selected head distinguishes the subset by shape in step 2. The contours disappear as position takes over during regrouping. |
| Scale ladder | Exponential zoom, a nested frame per rung and two HUD labels. The five illustrated rungs and cue times are retained in the example. | Illustration selection is explicit. Plain rungs show the scale frame for other subjects. Unaccented size frames and the restored city outline use connector ink for contrast. Illustration outlines use the shared connector stroke and at enlarged type scales the upper HUD label moves up only when the rendered text rectangles require clearance in the viewport. The card keeps its authored baselines at the default type scale. The rung count selects a schedule. |
| Aggregate | Data points, mean line, deviations, convergence and the result in five beats. | `values` drive the mean and deviations. Signed or very large data expands the vertical domain. Mean-line paint uses the connector role. The result uses compensated summation with binary scaling when needed to prevent overflow. Deviation rectangles animate height with square ends. Arithmetic cancellation applies to means. A median needs a different explanation. |
| Distribution | A row of observations falls into stacks, isolates the bulk and calls out the rightmost observation in four beats. | `samples` and `binCount` drive stacks. The bulk is the densest adjacent pair, with ties resolved left to right. Dense stacks compress their dots. The largest observation takes the top slot in its bin and the leader stays above it, including in a full 30-dot stack. Focus preserves the held-frame contrast floor. The source note uses muted text ink to retain the text floor. |
| Relationship | Two axes, scatter, dashed trend, vertical move and a callout in four beats. | The data supply points and the common shift. Least squares over baseline points determines the trend. Equal horizontal coordinates produce a vertical line. The derived reference trend can differ from the authored endpoints. Connector ink makes the trend readable, and the source note uses muted text ink. The plot fits complete dots inside the axes before and after the shift. The card example translates the points, trend and outlier callout nine units upward while keeping the 220-unit vertical scale. The derived trend is clipped along its slope across both positions. The callout can move to the opposite side of the point to stay in frame. |

All scenes use the player's named image, live captions, reduced motion and keyboard controls. Fitted text, inherited direction, light and dark themes, the shared token-derived corners and strokes, and per-element parts follow spec 264. Scene names and control labels are overridable. Callouts remain within the stage and use the shared writer, with connector parts named `co-line`. Halo widths follow the connector stroke token. Illustrations use rung-indexed IDs. The labels and active frame retain their independently addressable parts. The shared player resolves the inherited display font when fitting text and uses the primary text token for the selected step border to meet the enhanced contrast threshold.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S8, S9, S10, S11, S15, S16, S17, S18, S22, S23, S24, S25, S29, S30, S31, S32, S36, S37, S38, S39 | |
| Keyboard path | S5, S12, S19, S26, S33, S40 | |
| Assistive-tech outcome | S6, S13, S20, S27, S34, S41 | |
| Form participation | N/A | All six scenes present information and contribute no form value. |
| Theming | S7, S14, S21, S28, S35, S42 | |

## Gherkin

```gherkin
Feature: Quantities scenes explain figures and measured data
  Each scene presents the supplied data as a sequence of narrated frames.

  # S1
  Scenario: Key figure plays each narrated beat in order
    Given the Key figure example beginning with "How many seconds are in a day?"
    When the visible scene plays
    Then every authored step is announced and displays its corresponding caption

  # S2
  Scenario: Key figure fits data at both supported count limits
    Given two or six factors and one fewer sign
    When the viewer reaches the final step
    Then each factor and sign fits beside its neighbors on the stage

  # S3
  Scenario: Key figure reports all field errors before rendering
    Given a replacement explanation with one factor, two signs, a nonnumeric figure and one caption
    When the integrator supplies the replacement
    Then the errors identify the factor count, the sign count relative to the factors, the figure type and the caption count
    And the invalid explanation has no stage or controls

  # S4
  Scenario: Key figure presents complete steps under reduced motion
    Given Key figure following the viewer’s reduced-motion preference
    When the viewer enters a step
    Then the stage immediately shows that step’s end frame with its narrated caption

  # S5
  Scenario: Key figure opens the next step from the keyboard
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then step 2 is current with its corresponding caption
    And the Next step button retains visible focus

  # S6
  Scenario: Key figure exposes the scene name and narration to assistive technology
    Given a valid Key figure explanation
    When playback reaches step 2
    Then the stage is exposed as an image named "Key figure"
    And a polite live region announces the second caption

  # S7
  Scenario: Key figure can restyle one text part
    Given a frame with the "q" text visible
    When the integrator changes the ink token on that part
    Then the text uses the new ink and the other marks keep their previous paint

  # S8
  Scenario: Unit chart plays each narrated beat in order
    Given the Unit chart example beginning with "Picture 40 people."
    When the visible scene plays
    Then every authored step is announced and displays its corresponding caption

  # S9
  Scenario: Unit chart fits data at both supported count limits
    Given two or forty units with at least one unit in each group
    When the viewer reaches the final step
    Then the stage shows one equal pictogram per unit and separates the marked units from the rest

  # S10
  Scenario: Unit chart reports all field errors before rendering
    Given a replacement explanation with two total units, three marked units, a blank marked label and one caption
    When the integrator supplies the replacement
    Then the errors identify the marked count relative to the total, the blank label and the caption count
    And the invalid explanation has no stage or controls

  # S11
  Scenario: Unit chart presents complete steps under reduced motion
    Given Unit chart following the viewer’s reduced-motion preference
    When the viewer enters a step
    Then the stage immediately shows that step’s end frame with its narrated caption

  # S12
  Scenario: Unit chart opens the next step from the keyboard
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then step 2 is current with its corresponding caption
    And the Next step button retains visible focus

  # S13
  Scenario: Unit chart exposes the scene name and narration to assistive technology
    Given a valid Unit chart explanation
    When playback reaches step 2
    Then the stage is exposed as an image named "Unit chart"
    And a polite live region announces the second caption

  # S14
  Scenario: Unit chart can restyle one text part
    Given a frame with the "t1" text visible
    When the integrator changes the ink token on that part
    Then the text uses the new ink and the other marks keep their previous paint

  # S15
  Scenario: Scale ladder plays each narrated beat in order
    Given the Scale ladder example beginning with "A person: one meter."
    When the visible scene plays
    Then every authored step is announced and displays its corresponding caption

  # S16
  Scenario: Scale ladder fits data at both supported count limits
    Given two or six rungs, each with a size and object label
    When the viewer reaches the final step
    Then each size and its label fit at the bottom of the stage as the scale changes

  # S17
  Scenario: Scale ladder reports all field errors before rendering
    Given a replacement explanation with one rung with a numeric size and an unknown illustration, and three captions
    When the integrator supplies the replacement
    Then the errors identify the rung count, the size type, the illustration choice and the caption count
    And the invalid explanation has no stage or controls

  # S18
  Scenario: Scale ladder presents complete steps under reduced motion
    Given Scale ladder following the viewer’s reduced-motion preference
    When the viewer enters a step
    Then the stage immediately shows that step’s end frame with its narrated caption

  # S19
  Scenario: Scale ladder opens the next step from the keyboard
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then step 2 is current with its corresponding caption
    And the Next step button retains visible focus

  # S20
  Scenario: Scale ladder exposes the scene name and narration to assistive technology
    Given a valid Scale ladder explanation
    When playback reaches step 2
    Then the stage is exposed as an image named "Scale ladder"
    And a polite live region announces the second caption

  # S21
  Scenario: Scale ladder can restyle one text part
    Given a frame with the "a0" text visible
    When the integrator changes the ink token on that part
    Then the text uses the new ink and the other marks keep their previous paint

  # S22
  Scenario: Aggregate plays each narrated beat in order
    Given the Aggregate example beginning with "Eight values."
    When the visible scene plays
    Then every authored step is announced and displays its corresponding caption

  # S23
  Scenario: Aggregate fits data at both supported count limits
    Given two or eight measured values
    When the viewer reaches the final step
    Then each value gets a dot and all dots converge on the computed mean

  # S24
  Scenario: Aggregate reports all field errors before rendering
    Given a replacement explanation with one nonnumeric value, a result missing "{n}" and one caption
    When the integrator supplies the replacement
    Then the errors identify the value count and type, the result template and the caption count
    And the invalid explanation has no stage or controls

  # S25
  Scenario: Aggregate presents complete steps under reduced motion
    Given Aggregate following the viewer’s reduced-motion preference
    When the viewer enters a step
    Then the stage immediately shows that step’s end frame with its narrated caption

  # S26
  Scenario: Aggregate opens the next step from the keyboard
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then step 2 is current with its corresponding caption
    And the Next step button retains visible focus

  # S27
  Scenario: Aggregate exposes the scene name and narration to assistive technology
    Given a valid Aggregate explanation
    When playback reaches step 2
    Then the stage is exposed as an image named "Aggregate"
    And a polite live region announces the second caption

  # S28
  Scenario: Aggregate can restyle one text part
    Given a frame with the "ml" text visible
    When the integrator changes the ink token on that part
    Then the text uses the new ink and the other marks keep their previous paint

  # S29
  Scenario: Distribution plays each narrated beat in order
    Given the Distribution example beginning with "Each dot is one API request."
    When the visible scene plays
    Then every authored step is announced and displays its corresponding caption

  # S30
  Scenario: Distribution fits data at both supported count limits
    Given two or thirty observations with two to six tick labels and two to eight bins
    When the viewer reaches the final step
    Then every sample contributes one dot to its numeric bin and every tick fits beneath the axis

  # S31
  Scenario: Distribution reports all field errors before rendering
    Given a replacement explanation with one sample above the scale, nine bins, one tick label and one caption
    When the integrator supplies the replacement
    Then the errors identify the sample count and range, the bin count, the tick count and the caption count
    And the invalid explanation has no stage or controls

  # S32
  Scenario: Distribution presents complete steps under reduced motion
    Given Distribution following the viewer’s reduced-motion preference
    When the viewer enters a step
    Then the stage immediately shows that step’s end frame with its narrated caption

  # S33
  Scenario: Distribution opens the next step from the keyboard
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then step 2 is current with its corresponding caption
    And the Next step button retains visible focus

  # S34
  Scenario: Distribution exposes the scene name and narration to assistive technology
    Given a valid Distribution explanation
    When playback reaches step 2
    Then the stage is exposed as an image named "Distribution"
    And a polite live region announces the second caption

  # S35
  Scenario: Distribution can restyle one text part
    Given a frame with the "tk0" text visible
    When the integrator changes the ink token on that part
    Then the text uses the new ink and the other marks keep their previous paint

  # S36
  Scenario: Relationship plays each narrated beat in order
    Given the Relationship example beginning with "Each dot is a model: size across, cost up."
    When the visible scene plays
    Then every authored step is announced and displays its corresponding caption

  # S37
  Scenario: Relationship fits data at both supported count limits
    Given two or ten baseline points plus one designated outlier
    When the viewer reaches the final step
    Then every pair has its own mark, with the outlier still visible after the vertical shift

  # S38
  Scenario: Relationship reports all field errors before rendering
    Given a replacement explanation with one baseline point with a horizontal measure above the scale, a missing outlier coordinate, and one caption
    When the integrator supplies the replacement
    Then the errors identify the point count and horizontal range, the missing coordinate and the caption count
    And the invalid explanation has no stage or controls

  # S39
  Scenario: Relationship presents complete steps under reduced motion
    Given Relationship following the viewer’s reduced-motion preference
    When the viewer enters a step
    Then the stage immediately shows that step’s end frame with its narrated caption

  # S40
  Scenario: Relationship opens the next step from the keyboard
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then step 2 is current with its corresponding caption
    And the Next step button retains visible focus

  # S41
  Scenario: Relationship exposes the scene name and narration to assistive technology
    Given a valid Relationship explanation
    When playback reaches step 2
    Then the stage is exposed as an image named "Relationship"
    And a polite live region announces the second caption

  # S42
  Scenario: Relationship can restyle one text part
    Given a frame with the "lx" text visible
    When the integrator changes the ink token on that part
    Then the text uses the new ink and the other marks keep their previous paint
```
