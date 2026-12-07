# Code and AI scenes

Ship six independent scene tags for narrated code and AI examples. All inputs are inert authored data. The stage shows the supplied story, including execution state and tool payloads.

## Data and timing

Every tag uses the foundation player contract: a complete `spec` input or a direct JSON script, explicit `say`, presence-aware controls, `ki-step` and `ki-end`, and the player's methods and overridable labels. Each independent validation issue has a path, code and repair message. Stage labels use the card titles. Authors supply required content; sample data belongs to examples. Source code, tool calls and outputs are rendered as text.

| Scene | Counts and rationale | Step starts and duration, in seconds |
| --- | --- | --- |
| Code morph | 2–6 original fragments and 2–6 additions. The original and additions occupy independently fitted positions. | 0, 2.4, 4.4, 6.4 → 8.6 |
| Execution trace | 2–6 code lines and 2–6 variables. Five beats describe initialization, three passes and output. Optional `snapshots` holds the four pre-output states; each has a zero-based `line` in the supplied code and one text `values` entry per variable, in order. | 0, 1.8, 4, 6, 8 → 9.8 |
| Call stack | 2–6 code lines and 2–6 frames. Returns are 1–5, exactly one per non-root frame, deepest first. | 0, 2, 4.2, 6 → 9 |
| Sorting | 2–7 values. Seven preserves the illustrated selection sort. Decimal labels are kept verbatim; signed values sort numerically with a zero baseline. Tied minima resolve in current array order. | 2 values: 0, 2, 4 → 6; 3–4: 0, 1.6, 3.8, 5.8 → 7.4; 5–7: 0, 1.6, 3.5, 6.2, 7.8 → 9.4 |
| Token stream | 2–6 candidates in each round and exactly two picks because the scene shows one repeat. Each row has a unique token and a percentage string in 0–100; each pick occurs in its own list. Listed probabilities total at most 100%, allowing omitted candidates. The runtime checks membership, uniqueness and totals even when schema validation succeeds. An invalid probability does not suppress a total already over 100% among the valid entries. | 0, 1.8, 3.8, 5.6 → 8.6 |
| Agent loop | One request and one tool round trip. Exactly two verbs label its opposing arrows. | 0, 1.8, 4, 6 → 8.6 |

All card text fields accept at most 60 Unicode characters. Titles, labels and payloads are nonblank except source notes may be blank. A token candidate may include whitespace because it is model output. Each authored timeline stays within 6–11 seconds and each beat within 1.6–3 seconds.

## Derived from

All six retain their card stage geometry and choreography where compatible with the supported counts and accessibility floors. Panels derive from `ki-card`, highlights from `ki-list-item` selection, bars and cursors from `ki-indicator`, and controls from the foundation's `ki-scene-process` player and `ki-button` conventions. Connector marks take the foundation connector role. Fitting is applied to user text at every count. Parts expose structural marks in addition to the card's text parts, with lowercase IDs for the Code morph fragments.

- **Code morph** keeps both tags, the original code panel, shared-fragment travel and the later addition. The five-by-three arrangement retains the card's positions and fits the mono font to its character grid so the number travels intact. Other counts use a fitted grid with smaller type and six distinct line boxes to accommodate both fragment lists.
- **Execution trace** keeps the line cursor, variables, output and the sample's five beats. Snapshots supply the state that the card's drawing embedded. Each cursor and value update lands together on the authored line. This removes intermediate loop-line visits and staggered value updates that could invent states for other traces. With snapshots omitted, the cursor follows the scene's default line progression and the panel shows variable names. Add leading spaces to express indentation. At the output beat, the cursor fades as the output takes emphasis.
- **Call stack** keeps the left code panel, bottom-up stack and labelled return trips. At other depths, pushes and remaining returns share their beat, and frames compact to fit. The final beat is capped at three seconds. Delivered values accumulate below the code panel in return order so each value is still visible in held frames. The closing text takes the readable accent-text role.
- **Sorting** keeps selection-sort swaps and value labels. Values determine geometry and order. The settled state carries a check sign with its tone. The card's short opening and closing beats and long middle beat are retimed to clear the timing limits. Smaller arrays use fewer beats.
- **Token stream** keeps the candidate charts and two flights onto the prompt. Bar scale and picked rows follow the input, rather than presuming the first row is selected. The repeat is shortened to cap the fourth beat. The display line budgets all three text fragments before drawing. The prompt and picks concatenate exactly, including authored whitespace, in the stage direction. The card example supplies the leading space in the first pick. Whitespace-only candidates use a visible space glyph in the chart. The candidate bar loses its accent when its token leaves the chart.
- **Agent loop** keeps the request, two directional trips, payload panels and written answer. Request ink and all connectors use the foundation contrast roles.

At the authored reference count, panel corner ratios follow the card and the theme's radius scale. Bar corners use the shared mark token. The reference checks compare effective painted bounds, text, anchors and token roles. The legacy Token stream capture has a synthetic gap and held accents on the departed candidate bars and last pick. The comparison checks the new fragments against their measured neighbours and checks the neutral mark and text roles for those parts. Trace's reference profile adds the explicit snapshots needed to reproduce the values embedded in the card while the capture input keeps the card's field set. Trace's final frame has the cursor at the last code line and fades it as the output takes emphasis. Call stack checks its additional held return labels against the authored returns.

Call stack uses the optional `data.returnsLabel` above delivered return values in individual scenes, explainers and exports. The standalone `returns-label` attribute or `returnsLabel` property overrides the scene label. When the caller omits both labels, the register uses the default “Returns” heading. The heading uses the scene’s muted ink and label type role.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S7, S8, S9, S13, S14, S15, S19, S20, S21, S25, S26, S27, S31, S32, S33, S37, S38 | |
| Keyboard path | S5, S11, S17, S23, S29, S35 | |
| Assistive-tech outcome | S4, S10, S16, S22, S28, S34 | |
| Theming | S6, S12, S18, S24, S30, S36 | |
| Form participation | N/A | All six scenes present narrated illustrations and contribute no form value. |

## Behavior contract

```gherkin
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
    And the register uses the default "Returns" heading when neither label is supplied

  # S38
  Scenario: An explainer and storyboard use the authored return heading
    Given a Call stack scene with the Spanish return heading "Retornos"
    When an author previews or exports its explainer
    Then the delivered return values appear under "Retornos"
```
