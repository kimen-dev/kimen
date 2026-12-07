Feature: Code and AI scenes narrate authored examples
  A viewer can follow code changes, execution, sorting, generation and tool use.

  # S1
  Scenario: Code morph plays the authored sequence
    Given a scene with its example and one narration line per step
    When playback advances
    Then the caption follows every step
    And the original fragments move into the revised arrangement before the new fragments appear

  # S2
  Scenario: Code morph fits its supported boundaries
    Given a code-morph scene with two or six original fragments and two or six additions
    When the viewer reaches each step
    Then the shared and added fragments fit in the code panel

  # S3
  Scenario: Code morph rejects all independent input faults
    Given a scene ready to play
    When the viewer receives a replacement with a one-fragment original and seven additions
    Then the stage and controls are cleared
    And each input error is reported

  # S4
  Scenario: Code morph exposes a named stage and held steps
    Given a viewer who requests reduced motion
    When the viewer visits the steps
    Then the stage has the scene name and shows each step end
    And the current narration is announced politely

  # S5
  Scenario: Code morph advances from the keyboard
    Given the next-step control has focus
    When the viewer presses Space
    Then the scene advances one step and retains focus

  # S6
  Scenario: Code morph accepts a local paint override
    Given a paused scene with one customised part
    When the step is shown
    Then the part takes the supplied token and the surrounding scene retains its paint

  # S7
  Scenario: Execution trace plays the authored sequence
    Given a scene with its example and one narration line per step
    When playback advances
    Then the caption follows every step
    And the cursor and variable panel follow the recorded execution through its output

  # S8
  Scenario: Execution trace fits its supported boundaries
    Given a trace scene with two or six code lines and two or six variables
    When the viewer reaches each step
    Then the cursor and populated variable rows fit in their panels

  # S9
  Scenario: Execution trace rejects all independent input faults
    Given a scene ready to play
    When the viewer receives a replacement with a snapshot with an out-of-range line and the wrong number of variable values
    Then the stage and controls are cleared
    And each input error is reported

  # S10
  Scenario: Execution trace exposes a named stage and held steps
    Given a viewer who requests reduced motion
    When the viewer visits the steps
    Then the stage has the scene name and shows each step end
    And the current narration is announced politely

  # S11
  Scenario: Execution trace advances from the keyboard
    Given the next-step control has focus
    When the viewer presses Space
    Then the scene advances one step and retains focus

  # S12
  Scenario: Execution trace accepts a local paint override
    Given a paused scene with one customised part
    When the step is shown
    Then the part takes the supplied token and the surrounding scene retains its paint

  # S13
  Scenario: Call stack plays the authored sequence
    Given a scene with its example and one narration line per step
    When playback advances
    Then the caption follows every step
    And frames push in order and return values travel back to their callers

  # S14
  Scenario: Call stack fits its supported boundaries
    Given a call-stack scene with two or six frames and two or six code lines
    When the viewer reaches each step
    Then the frames fit above the stack heading and unwind to the root frame

  # S15
  Scenario: Call stack rejects all independent input faults
    Given a scene ready to play
    When the viewer receives a replacement with a stack with the wrong number of returns and too few code lines
    Then the stage and controls are cleared
    And each input error is reported

  # S16
  Scenario: Call stack exposes a named stage and held steps
    Given a viewer who requests reduced motion
    When the viewer visits the steps
    Then the stage has the scene name and shows each step end
    And delivered return values remain visible
    And the current narration is announced politely

  # S17
  Scenario: Call stack advances from the keyboard
    Given the next-step control has focus
    When the viewer presses Space
    Then the scene advances one step and retains focus

  # S18
  Scenario: Call stack accepts a local paint override
    Given a paused scene with one customised part
    When the step is shown
    Then the part takes the supplied token and the surrounding scene retains its paint

  # S19
  Scenario: Sorting plays the authored sequence
    Given a scene with its example and one narration line per step
    When playback advances
    Then the caption follows every step
    And the smallest unsettled value moves into place until the array is sorted

  # S20
  Scenario: Sorting fits its supported boundaries
    Given a sorting scene with two or seven values
    When the viewer reaches each step
    Then the bars fit and their final labels read in ascending order

  # S21
  Scenario: Sorting rejects all independent input faults
    Given a scene ready to play
    When the viewer receives a replacement with an oversized array with a nonnumeric label
    Then the stage and controls are cleared
    And each input error is reported

  # S22
  Scenario: Sorting exposes a named stage and held steps
    Given a viewer who requests reduced motion
    When the viewer visits the steps
    Then the stage has the scene name and shows each step end
    And the current narration is announced politely

  # S23
  Scenario: Sorting advances from the keyboard
    Given the next-step control has focus
    When the viewer presses Space
    Then the scene advances one step and retains focus

  # S24
  Scenario: Sorting accepts a local paint override
    Given a paused scene with one customised part
    When the step is shown
    Then the part takes the supplied token and the surrounding scene retains its paint

  # S25
  Scenario: Token stream plays the authored sequence
    Given a scene with its example and one narration line per step
    When playback advances
    Then the caption follows every step
    And two selected candidates join the prompt after their probabilities are shown

  # S26
  Scenario: Token stream fits its supported boundaries
    Given a token-stream scene with two or six candidates per round
    When the viewer reaches each step
    Then the prompt and probability rows fit without overlapping

  # S27
  Scenario: Token stream rejects all independent input faults
    Given a scene ready to play
    When the viewer receives a replacement with a missing pick, an invalid probability and an overfull candidate list
    Then the stage and controls are cleared
    And each input error is reported

  # S28
  Scenario: Token stream exposes a named stage and held steps
    Given a viewer who requests reduced motion
    When the viewer visits the steps
    Then the stage has the scene name and shows each step end
    And the current narration is announced politely

  # S29
  Scenario: Token stream advances from the keyboard
    Given the next-step control has focus
    When the viewer presses Space
    Then the scene advances one step and retains focus

  # S30
  Scenario: Token stream accepts a local paint override
    Given a paused scene with one customised part
    When the step is shown
    Then the part takes the supplied token and the surrounding scene retains its paint

  # S31
  Scenario: Agent loop plays the authored sequence
    Given a scene with its example and one narration line per step
    When playback advances
    Then the caption follows every step
    And one request, tool call, result and answer appear in order

  # S32
  Scenario: Agent loop fits its supported boundaries
    Given a agent-loop scene with one tool round trip and two arrow labels at the text length limit
    When the viewer reaches each step
    Then the request, payloads, actor labels and answer fit on the stage

  # S33
  Scenario: Agent loop rejects all independent input faults
    Given a scene ready to play
    When the viewer receives a replacement with a one-label direction list and an oversized payload
    Then the stage and controls are cleared
    And each input error is reported

  # S34
  Scenario: Agent loop exposes a named stage and held steps
    Given a viewer who requests reduced motion
    When the viewer visits the steps
    Then the stage has the scene name and shows each step end
    And the current narration is announced politely

  # S35
  Scenario: Agent loop advances from the keyboard
    Given the next-step control has focus
    When the viewer presses Space
    Then the scene advances one step and retains focus

  # S36
  Scenario: Agent loop accepts a local paint override
    Given a paused scene with one customised part
    When the step is shown
    Then the part takes the supplied token and the surrounding scene retains its paint

  # S37
  Scenario: Delivered return values have a localizable heading
    Given a call stack explaining nested calls
    When the first returned value reaches the register
    Then the register uses the standalone label or the authored scene label
    And the register presents the values without a heading when neither label is supplied

  # S38
  Scenario: An explainer and storyboard use the authored return heading
    Given a Call stack scene with the Spanish return heading "Retornos"
    When an author previews or exports its explainer
    Then the delivered return values appear under "Retornos"
