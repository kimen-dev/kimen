Feature: Native form controls participate in mobile accessibility
  People can reach each choice, activate controls and edit values using native input and accessibility.

  # S1
  Scenario: Accessibility tap activates a checkbox once
    Given a native checkbox labeled "Europe" is unchecked
    When VoiceOver activates Europe
    Then Europe reports one change to checked

  # S2
  Scenario: Moving focus leaves the selected radio unchanged
    Given the native Regions group has Europe selected and Americas unselected
    When the platform moves hardware focus to Americas
    Then Europe stays selected
    And Americas remains available for activation

  # S3
  Scenario: Large text keeps a multiline entry available
    Given a native textarea displays "Shipping instructions"
    When the device uses 200 percent text scaling
    Then the label and editor scale with the device
    And the editor retains room for the declared rows

  # S4
  Scenario: Native accessibility adjustment changes a quantity
    Given the native Seats field displays 3 with a maximum of 4
    When assistive technology invokes its increment action
    Then Seats reports a quantity of 4

  # S5
  Scenario: Copy a native choice label independently of activation
    Given a native choice with a visible label and a separate Copy action
    When a person activates Copy
    Then the application receives the label without changing the choice

  # S6
  Scenario: A single-line value centres and grows with larger text
    Given a single-line field on iOS with the text size at 200 percent
    When the field shows its value
    Then the value is centred in the field and the field grows to hold it
