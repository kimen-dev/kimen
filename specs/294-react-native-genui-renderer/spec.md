# Spec 294 — Native GenUI renderer

A native application supplies a complete neutral spec to `KiGenUiView`. A valid
replacement reconciles the existing component tree. An invalid replacement
clears the surface and reports structured diagnostics. Stateful children retain
their identity while their tag and authored ID remain the same within the same
parent and slot. Without an ID, identity follows the slot position. Moving a
view between parents follows React's normal remount semantics.

Native validates the same neutral shape, version, URL and action rules and
budgets as web before resolving the closed native view map. The native map is
derived from the catalog and the landed entries in the native manifest. Its
inventory is available without loading the renderer. Browser primitives and
node capabilities without a native mapping are rejected with a path. Authored
IDs serve as local identities. They are never forwarded as native view IDs.

The native stream follows 028's complete-subtree push and close semantics.
An invalid push halts the stream and leaves earlier valid subtrees visible.
A stream has one accumulated node and byte budget and one action-rate budget.
Partial JSON parsing and ID-addressed live operations belong to other contracts.

Appearance and accessibility come from the resolved Kimen native components
and the host's theme. Diagnostics are data. The host can show them using text.

Each surface supplies a trusted registry of native components and their theme
groups. Preflight rejects tags outside that registry and verifies the required
groups against the active theme provider before mounting a view. Slots that
identify children by component require the canonical registration. The optional
full registry is a separate entry. A stream buffered before mounting is checked
against the provider before any buffered subtree is displayed.

## Derived from

- [028 guarded renderer](../028-guarded-renderer/feature.feature) for validation, diagnostics, streaming and actions.
- [277 native foundation](../277-react-native-foundation/spec.md) for native views, portable imports and generation.
- [069 ki-icon](../069-ki-icon/feature.feature) for unavailable glyphs, passive icons and a host-selected vocabulary.

## Native applicability of 028

| Web S-ID | Applicability | Native outcome |
| --- | --- | --- |
| S1 | Applies | Render the same catalog card, button and declared props using native components. |
| S2 | Applies | Reject a tag missing from the catalog. |
| S3 | Applies | Reject an undeclared prop. |
| S4 | Adapted | Dispatch the declared action from the native control with the same data. |
| S5 | Applies | Reject an undeclared event. |
| S6 | Adapted | Native text renders markup verbatim. |
| S7 | Applies | Reject executable URL values. |
| S8 | Applies | Reject forbidden keys at the shared purity wall. |
| S9 | Applies | Reject input exceeding depth, node or byte budgets. |
| S10 | Applies | Return the same path, rule and offending value. |
| S11 | Adapted | Show the first validated subtree through React while the stream remains open. |
| S12 | Adapted | Halt an invalid native push and preserve validated subtrees. |
| S13 | Applies | Reject incompatible catalog schema versions. |
| S14 | Applies | Render a supported spec exactly at the budgets. |
| S15 | Applies | Halt the native stream at its accumulated byte budget. |
| S16 | Adapted | A host displays diagnostic values in native text. |
| S17 | Adapted | Native checkbox, switch and tabs report their live declared value. |
| S18 | Applies | Activity inside a selected tab panel dispatches no tab action. |
| S19 | Applies | Reject ambiguous activations. |
| S20 | Applies | Inherited names never become declarations. |
| S21 | Applies | Reject a missing required prop. |
| S22 | Applies | Reject numbers outside their declared bounds. |
| S23 | Applies | Apply the same origin policy. |

## Pilot closure

| Web S-ID | Applicability | Native outcome |
| --- | --- | --- |
| 069/S6 | Applies | Unregistered names are rejected and diagnosed. |
| 069/S11 | Applies | An action bound to an icon is rejected. |
| 069/S14 | Adapted | The native host offers only explicitly selected and registered glyphs. The native tag inventory is generated separately. |

## Scenario families

| Family | Coverage | Reason where inapplicable |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S6, S7, S9 | |
| Keyboard path | N/A | Existing native controls own keyboard input and focus traversal. |
| Assistive-tech outcome | S5 | |
| Form participation | N/A | Native rendering delegates application form ownership to its controls and host. |
| Theming | S8 | |

## Founder review

Review the new native guardrail and minor API. Hardware and assistive-technology
focus require device verification.

## Feature contract

```gherkin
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
```
