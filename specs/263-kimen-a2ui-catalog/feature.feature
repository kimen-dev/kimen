Feature: Kimen components on A2UI surfaces
  An agent can use Kimen's guarded catalog when the host advertises it.

  # S1
  Scenario: Every neutral component has a reproducible A2UI schema
    Given the neutral Kimen catalog
    When its A2UI catalog is generated twice
    Then both documents match and declare every component's props, slots and events

  # S2
  Scenario: Both protocol versions accept the advertised Kimen catalog
    Given the host advertises the Kimen catalog for both protocol versions
    When an agent selects it as the surface catalog
    Then a form control, a dialog and a progress indicator render from the Kimen catalog

  # S3
  Scenario: A 1.0 component selects its own catalog
    Given a 1.0 surface with an upstream basic layout
    When a child selects the Kimen catalog explicitly
    Then the layout and the Kimen child render together

  # S4
  Scenario: An invalid extension component cannot change the surface
    Given an existing surface using the Kimen catalog
    When an agent sends an unknown type, property, event or unsafe URL
    Then the update is rejected and the displayed surface stays in place

  # S5
  Scenario: A declared component event reports an A2UI action
    Given a Kimen confirmation with approval and denial bound to separate actions
    When the person denies the confirmation
    Then the adapter reports the denial with the confirmation as its source

  # S6
  Scenario: A model update keeps existing controls live
    Given a Kimen surface with a focused edited field and a progress indicator
    When the agent updates the progress value in the data model
    Then the progress value changes
    And the field keeps its focus and edit

  # S7
  Scenario: The upstream basic catalog keeps its existing behavior
    Given a surface using the upstream basic catalog
    When the agent sends a Kimen type under the basic catalog ID
    Then the basic-catalog fallback is shown

  # S8
  Scenario: An authored accessible name overrides a button label
    Given a Kimen action with visible text and an explicit accessible name
    When the action appears on the surface
    Then assistive technology announces the explicit name
