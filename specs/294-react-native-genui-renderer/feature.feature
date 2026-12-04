Feature: Native generative UI renderer
  An application displays guarded neutral specs as Kimen views on a phone.

  Rule: A replacement preserves the identity of unchanged native views

    # S1
    Scenario: A replacement keeps a text field in place
      Given a surface showing a text field with the stable identity "email"
      And the person has typed "hello" into the field
      When the application replaces the spec and adds a sibling before the field
      Then the same field still contains "hello"
      And the existing field stays mounted

    # S2
    Scenario: A rejected replacement clears the surface as one operation
      Given a surface showing a valid card
      When the application replaces it with a card containing a catalog tag unavailable on native
      Then the surface is empty
      And the application receives the unavailable tag and its path

  Rule: The native catalog exposes its supported tags and the host selects glyphs

    # S3
    Scenario: The host constrains generation to native catalog tags
      Given the application requests the native inventory
      When it prepares the vocabulary for generation
      Then the vocabulary contains "ki-button" and "ki-icon"
      And the vocabulary excludes "ki-data-table" and browser layout tags

    # S4
    Scenario: The application explicitly offers a registered glyph to the spec
      Given the application offers only the registered glyph "circle-check"
      When a spec requests "circle-check" alongside "triangle-alert"
      Then the surface is empty
      And the diagnostic names "triangle-alert" as unavailable

    # S5
    Scenario: The guarded action uses the native accessibility activation
      Given an accessible button named "Pay now" bound to "submit-order"
      When the person activates the button through its accessibility action
      Then the application receives one "submit-order" report

  Rule: Native slots accept only content their views can display

    # S6
    Scenario: A slot displays supported text and rejects unsupported children
      Given the application can display dialog and Markdown content
      When the application submits dialog footer text and a Markdown slot containing a badge in separate specs
      Then the dialog displays its footer text
      And the Markdown spec is rejected with a diagnostic at the badge's slot position

  Rule: A native surface has a closed registry with loaded theme groups

    # S7
    Scenario: A surface rejects a tag outside its registry
      Given the application registers cards for a surface
      When the surface receives a spec containing a badge
      Then no element from the spec is mounted
      And the diagnostic names the unregistered tag

    # S8
    Scenario: A surface rejects a view with missing theme groups
      Given the application registers badges without loading its badge theme group
      When the surface receives a spec containing a badge
      Then no element from the spec is mounted
      And the diagnostic names the missing badge theme group

    # S9
    Scenario: A composite requires its canonical child view
      Given the application registers a wrapper for a radio inside a radio group
      When the surface receives that group inside a card
      Then no element from the spec is mounted
      And the diagnostic names the incompatible radio registration
