# Video pieces and systems scenes

**Feature branch** `feat/animation-video-systems` · **Created** 2026-12-01

## Public contract

Each scene uses the foundation player and accepts one closed `spec` with `type`, `data` and `say`. A direct child JSON script is available on the HTML path. Required content is nonblank text up to 60 Unicode code points. A source note, where supported, may be omitted and renders no note when blank. Each caption is nonblank and at most 280 code points. Validation reports every independent error before clearing the scene and controls. These fields contain labels and text only. The cards declare no enum or cross-field equality constraint. Menu labels and headings can therefore use independent wording.

| Scene | Data and count | Step starts in seconds | Duration | Choose it for |
| --- | --- | --- | --- | --- |
| Chapter card | Required chapter number, kicker and exactly two title lines. Two lines are the card's authored composition and write in the same beat. | 0, 1.6, 3.6 | 6 | Opening a chapter. Follow it with a scene that explains the subject. |
| Lower third | Required name and role, optional note. The two stacked bars identify one speaker or place. | 0, 1.6, 3.2, 5.8 | 7.4 | Identifying a speaker or a place. |
| UI walkthrough | Exactly three menu entries and two headings, plus required setting and confirmation text. The third menu entry opens the destination, and the two headings are for the initial and destination screens. | 0, 1.6, 3.8, 6.2 | 8.6 | A simplified interaction. Use footage for an exact recording or Process for a procedure without an interface. |
| Agent simulation | Required curve title and exactly three state labels in healthy, infected, recovered order, plus an optional note. The model fixes its population at fifty. | 0, 1.8, 3.4, 6.2 | 9.2 | Emergence from many local interactions. Use Exponential for a known compound formula or Timeline for dated events. |
| Chance and sampling | The empty data object. Seven peg rows, eight bins and forty falls define the demonstration. | 0, 2.2, 4.2, 7.6 | 9.6 | Emergence of a distribution from repeated random outcomes. Use Distribution for measurements or Big number for one result. |

The five tags use the shared named image, polite captions, native playback controls, keyboard focus rings, `ki-step`, `ki-end`, reduced-motion step ends, and player methods. The animation catalog and A2UI extension derive their entries from each opted-in descriptor. Component parts expose per-element theming. Source content always comes from the caller.

## Derived from

The shared stage and caption take their surface, hairline and type hierarchy from `ki-card`. Essential marks and connectors use the roles of `ki-chart` and `ki-diagram`. The playback controls use `ki-icon-button` and `ki-button` roles, the time control uses `ki-slider` roles, and invalid input uses `ki-alert` roles.

| Scene | Prototype behavior retained | Deviations |
| --- | --- | --- |
| Chapter card | Large chapter number and kicker enter, two lines write, then the rule draws at the card coordinates. | First cue grows by 0.2 s, second by 0.2 s, and the following motions shift with the cues so total duration reaches 6 s. The number uses the accent text role. Text is fitted to the space reserved for each line. Punctuation reveals with its adjacent word, and text without words reveals by grapheme. |
| Lower third | Speaker silhouette, growing accent bar and two advancing and retracting wipes with a source note on the HUD. | First and second cues grow by 0.4 s each. The name, role and exit motions shift with them. A custom source note is optional. Bars reserve fitted text areas, and the wipes use measured text and shape bounds. The source note fits in the rightmost 92 units before its original anchor, beyond the silhouette. The role text uses on-ink against the strong role bar for contrast. |
| UI walkthrough | Cursor opens the third menu item, zooms toward the switch, changes its position and returns to a full view with confirmation. | Text fits the sidebar and the setting row. The menu highlight returns to neutral on toggle so only the switch carries the active accent. Clicks use the shared single pulse and the zoom may crop inactive interface chrome. The destination heading and third menu label stay opaque during zoom for text contrast. The track and knob finish their entrance within the open-screen cue, so its held frame shows the complete switch in the off position. The confirmation text is the visible positive cue. |
| Agent simulation | Seeded reflected motion, three states, a contact-driven curve smoothed over adjacent samples, and the source HUD. | The final 3.6 s of model time plays over a 3 s cue, keeping the final model state. Healthy and recovered agents use two neutral series tones. The infected state and its labeled curve retain negative ink. Infected dots carry a horizontal line and recovered dots carry a cross. The legend uses the same shapes so the states can be read without distinguishing the fills. The dots retain their centers and radii. Text is fitted in dedicated chart, legend and source regions. |
| Chance and sampling | Seeded left-right falls, fixed peg and bin layout, staggered arrivals, and theoretical bell curve. | Bin dividers use connector ink for contrast. The tallest stack rises above the bin lip. Each ball stops at its existing stack height, so tall stacks catch a falling ball before the lip. At the third step end, the production frame draws balls 35 and 37 higher during their descent. The reference comparison accounts for those two vertical coordinates. The first ball returns to neutral when the bell draws so the bell has the active accent. The bell, peg board and balls have named parts. |

All five use the foundation's serialized spec and English label overrides. Required content has no sample fallback. Authored type and geometry use existing scene tokens for font families, paint, strokes and shape, with width and height fitting. Standalone labels also fit their measured SVG bounds to their horizontal regions after layout. This accounts for glyph overhang beyond the text advance and preserves the authored baselines. Step-end references use the card spec and capture times. For the three adjusted schedules, the comparison pairs corresponding production and card step ends.

## Scenario Family Coverage

| Family | Chapter card | Lower third | UI walkthrough | Agent simulation | Chance and sampling |
| --- | --- | --- | --- | --- | --- |
| Core behavior | S1–S4 | S8–S11 | S15–S18 | S22–S25 | S29–S32 |
| Keyboard path | S5 | S12 | S19 | S26 | S33 |
| Assistive-tech outcome | S6 | S13 | S20 | S27 | S34 |
| Form participation | N/A | N/A | N/A | N/A | N/A |
| Theming | S7 | S14 | S21 | S28 | S35 |

These presentation controls only affect playback. The depicted switch in UI walkthrough is an illustration, and none of the five scenes contributes a form value.

## Gherkin

```gherkin
Feature: Video pieces and systems scenes narrate one change at a time

  # S1
  Scenario: Chapter card plays the authored beats with narration
    Given a valid chapter card with “02”, “Chapter” and a two-line title
    When the visible scene plays
    Then the number, title and closing rule appear in order
    And each step displays its corresponding narration line

  # S2
  Scenario: Chapter card fits the authored geometry
    Given two title lines, including long Latin and right-to-left labels
    When the integrator samples the step ends
    Then both lines fit beside the number within the 640 by 360 stage

  # S3
  Scenario: Chapter card rejects invalid data with all independent errors
    Given a scene displaying a valid chapter card with “02”, “Chapter” and a two-line title
    When its spec is replaced with one title line, a numeric kicker and only one caption
    Then the stage and controls disappear
    And the errors identify data.title, data.kicker and say

  # S4
  Scenario: Chapter card shows every step end in reduced motion
    Given a valid chapter card with “02”, “Chapter” and a two-line title in reduced motion
    When the integrator samples each step at its start and halfway through
    Then both samples show the same complete step end with its corresponding caption

  # S5
  Scenario: Keyboard advances the chapter card
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then the second caption appears and the focused button keeps its visible focus ring

  # S6
  Scenario: Assistive technology identifies the chapter card and current caption
    Given a valid chapter card with “02”, “Chapter” and a two-line title
    When the scene reaches its second step
    Then the stage is an image named “Chapter card”
    And the second narration line is exposed in a polite live region

  # S7
  Scenario: A part override restyles one chapter card element
    Given the scene is paused with the selected element visible
    When the integrator overrides a paint token on its part
    Then the selected element takes the new paint and another element retains its paint

  # S8
  Scenario: Lower third plays the authored beats with narration
    Given a valid lower third identifying “Ana Ruiz” as “Platform engineer”
    When the visible scene plays
    Then the name enters, the role follows, and both leave
    And each step displays its corresponding narration line

  # S9
  Scenario: Lower third fits the authored geometry
    Given long names and roles in Latin and right-to-left text, with and without a long source note
    When the integrator samples the step ends
    Then the name and role fit in their respective bars and the note fits beneath the bars and to the right of the silhouette

  # S10
  Scenario: Lower third rejects invalid data with all independent errors
    Given a scene displaying a valid lower third identifying “Ana Ruiz” as “Platform engineer”
    When its spec is replaced with a numeric name, a missing role, an unknown color and only one caption
    Then the stage and controls disappear
    And the errors identify data.name, data.role, data.color and say

  # S11
  Scenario: Lower third shows every step end in reduced motion
    Given a valid lower third identifying “Ana Ruiz” as “Platform engineer” in reduced motion
    When the integrator samples each step at its start and halfway through
    Then both samples show the same complete step end with its corresponding caption

  # S12
  Scenario: Keyboard advances the lower third
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then the second caption appears and the focused button keeps its visible focus ring

  # S13
  Scenario: Assistive technology identifies the lower third and current caption
    Given a valid lower third identifying “Ana Ruiz” as “Platform engineer”
    When the scene reaches its second step
    Then the stage is an image named “Lower third”
    And the second narration line is exposed in a polite live region

  # S14
  Scenario: A part override restyles one lower third element
    Given the scene is paused with the selected element visible
    When the integrator overrides a paint token on its part
    Then the selected element takes the new paint and another element retains its paint

  # S15
  Scenario: UI walkthrough plays the authored beats with narration
    Given a valid walkthrough that opens “Settings” and switches “Dark mode” on
    When the visible scene plays
    Then the cursor opens the second screen, toggles the setting and shows “On”
    And each step displays its corresponding narration line

  # S16
  Scenario: UI walkthrough fits the authored geometry
    Given three menu entries and two screen headings
    When the integrator samples the step ends
    Then the labels fit their regions, the heading and setting stay in view when zoomed, and the cursor visits the third menu entry and switch

  # S17
  Scenario: UI walkthrough rejects invalid data with all independent errors
    Given a scene displaying a valid walkthrough that opens “Settings” and switches “Dark mode” on
    When its spec is replaced with two menu entries, three headings, a numeric setting and only one caption
    Then the stage and controls disappear
    And the errors identify data.menu, data.screens, data.setting and say

  # S18
  Scenario: UI walkthrough shows every step end in reduced motion
    Given a valid walkthrough that opens “Settings” and switches “Dark mode” on in reduced motion
    When the integrator samples each step at its start and halfway through
    Then both samples show the same complete step end with its corresponding caption

  # S19
  Scenario: Keyboard advances the ui walkthrough
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then the second caption appears and the focused button keeps its visible focus ring

  # S20
  Scenario: Assistive technology identifies the ui walkthrough and current caption
    Given a valid walkthrough that opens “Settings” and switches “Dark mode” on
    When the scene reaches its second step
    Then the stage is an image named “UI walkthrough”
    And the second narration line is exposed in a polite live region

  # S21
  Scenario: A part override restyles one ui walkthrough element
    Given the scene is paused with the selected element visible
    When the integrator overrides a paint token on its part
    Then the selected element takes the new paint and another element retains its paint

  # S22
  Scenario: Agent simulation plays the authored beats with narration
    Given a valid simulation of fifty agents with healthy, infected and recovered labels
    When the visible scene plays
    Then agents change state with the marks shown in the legend and the curve grows alongside them
    And each step displays its corresponding narration line

  # S23
  Scenario: Agent simulation fits the authored geometry
    Given three state labels and a curve title, with and without a source note
    When the integrator samples the step ends
    Then the legend, chart title and any source note fit their regions and the agents stay in the enclosure

  # S24
  Scenario: Agent simulation rejects invalid data with all independent errors
    Given a scene displaying a valid simulation of fifty agents with healthy, infected and recovered labels
    When its spec is replaced with two legend entries, a numeric curve title, a numeric note and only one caption
    Then the stage and controls disappear
    And the errors identify data.legend, data.chart, data.note and say

  # S25
  Scenario: Agent simulation shows every step end in reduced motion
    Given a valid simulation of fifty agents with healthy, infected and recovered labels in reduced motion
    When the integrator samples each step at its start and halfway through
    Then both samples show the same complete step end with its corresponding caption

  # S26
  Scenario: Keyboard advances the agent simulation
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then the second caption appears and the focused button keeps its visible focus ring

  # S27
  Scenario: Assistive technology identifies the agent simulation and current caption
    Given a valid simulation of fifty agents with healthy, infected and recovered labels
    When the scene reaches its second step
    Then the stage is an image named “Agent simulation”
    And the second narration line is exposed in a polite live region

  # S28
  Scenario: A part override restyles one agent simulation element
    Given the scene is paused with the selected element visible
    When the integrator overrides a paint token on its part
    Then the selected element takes the new paint and another element retains its paint

  # S29
  Scenario: Chance and sampling plays the authored beats with narration
    Given a valid sampling board with four narration lines
    When the visible scene plays
    Then one ball falls first, more accumulate, and the bell line appears
    And each step displays its corresponding narration line

  # S30
  Scenario: Chance and sampling fits the authored geometry
    Given the fixed seven-row board with forty balls
    When the integrator samples the step ends
    Then the balls stop on their stacks over the eight bin positions within the 640 by 360 stage

  # S31
  Scenario: Chance and sampling rejects invalid data with all independent errors
    Given a scene displaying a valid sampling board with four narration lines
    When its spec is replaced with a count, a seed and only one caption
    Then the stage and controls disappear
    And the errors identify data.count, data.seed and say

  # S32
  Scenario: Chance and sampling shows every step end in reduced motion
    Given a valid sampling board with four narration lines in reduced motion
    When the integrator samples each step at its start and halfway through
    Then both samples show the same complete step end with its corresponding caption

  # S33
  Scenario: Keyboard advances the chance and sampling
    Given the Next step button is focused during the introduction
    When the viewer presses Space
    Then the second caption appears and the focused button keeps its visible focus ring

  # S34
  Scenario: Assistive technology identifies the chance and sampling and current caption
    Given a valid sampling board with four narration lines
    When the scene reaches its second step
    Then the stage is an image named “Chance and sampling”
    And the second narration line is exposed in a polite live region

  # S35
  Scenario: A part override restyles one chance and sampling element
    Given the scene is paused with the selected element visible
    When the integrator overrides a paint token on its part
    Then the selected element takes the new paint and another element retains its paint
```
