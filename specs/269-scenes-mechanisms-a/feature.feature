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
    Then the stage shows one proportional bar per count with its value and the largest loss highlighted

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
