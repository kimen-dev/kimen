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
