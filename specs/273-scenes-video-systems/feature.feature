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
