# Create Record and List Detail patterns

## Derived from

Create Record uses Page Header and Breadcrumb, Form with Input, Textarea, Select, Radio Group, Switch and Combobox, and Button for the sticky actions. List Detail uses Filter Bar, Button and Badge for navigation, Split Panel for resizing, and Tabs with Description List for record data. Selected items use sidebar current tokens.

Create Record accepts inline fields or a closed object schema, directly or by a local reference in `defs`. Schema properties expand to independently named Kimen controls in the same Form. This preserves the guarded collection, validation, focus, and draft update contract. Switches contribute boolean values. Comboboxes accept a search placeholder and option descriptions. Ancestor breadcrumbs can be text on standalone surfaces. Create and Save draft use guarded collection and report validated values under `field-<key>`. List Detail projects named columns from host rows or inline rows. The host owns filtering and routing. List Detail uses Filter Bar search and filter menus in place of standalone input and filter chips. The list and detail remain visible together on wide surfaces.

Choice values can start with a digit, so radio options can use retention periods such as `30`, `90` and `365`. Section and field keys still start with a letter. List Detail gives the results and detail panes stable patch targets. A full repaint of the same block restores the user's split position and the active search selection.

| Family | Scenarios | Rationale |
| --- | --- | --- |
| Core behavior | S1, S2, S6 | |
| Keyboard path | S5 | |
| Assistive-tech outcome | S3, S4, S7, S8 | |
| Form participation | S5, S6, S7 | |
| Theming | S3, S4 | |

## Behavior contract

```gherkin
Feature: Create Record and List Detail patterns
  # S1
  Scenario: Record creation groups fields by purpose
    Given a Create Record form with Basics and Data sections
    When the host expands the page
    Then each section names its fields and the submit intent collects their values

  # S2
  Scenario: List Detail projects the chosen record
    Given a List Detail page with two tickets
    When the host expands the page
    Then the selected ticket supplies the detail fields and tab content

  # S3
  Scenario: Record forms reflow with named groups
    Given a Create Record page in a narrow surface
    When the host renders the page
    Then each section reason sits above its named field group

  # S4
  Scenario: The narrow ticket browser shows the active pane
    Given a List Detail page with a selected ticket in detail view
    When the host renders a narrow page
    Then the detail heading and Back action are visible

  # S5
  Scenario: An invalid create attempt focuses the first field
    Given a form with an empty required name
    When the person activates Create by keyboard
    Then the first invalid field receives focus and no create intent leaves

  # S6
  Scenario: Schema-defined sections collect the same values as inline fields
    Given a Create Record section that references a local object schema with a required Name and a Private switch
    When the person submits a valid record
    Then the create intent carries the name and boolean switch under their field keys

  # S7
  Scenario: A schema section cannot bypass field validation
    Given an empty required Name from a section schema
    When the person saves a draft
    Then Name receives focus and no save intent leaves

  # S8
  Scenario: Invite options distinguish people with the same name
    Given a Members combobox with a search placeholder and option descriptions
    When the person searches for an invitee
    Then the search field and each matching option expose the authored copy
```
