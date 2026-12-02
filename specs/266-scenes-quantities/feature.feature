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
