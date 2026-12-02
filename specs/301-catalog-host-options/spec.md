# Spec 301 · Catalog options for an MCP host

## Derived from

Desktop integration feedback on Kimen 0.9.0, points 2, 8 and 10. The host selects its own component vocabulary and sends UI specs through the guarded renderer. Spec 032 defines catalog registration and spec 033 defines emitter artifacts.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2 | Covers prompt and catalog contracts at the host boundary. |
| Keyboard path | | N/A. These options add no keyboard interaction. |
| Assistive-tech outcome | | N/A. These options add no accessible control or state. |
| Form participation | | N/A. These options add no form control. |
| Theming | | N/A. The existing component styles govern accepted nodes. |

## Gherkin

```gherkin
Feature: Catalog options for an MCP host
  A host can advertise and enforce a catalog narrowed to the UI it supports.

  # S1
  Scenario: Filtered prompt guidance follows available props
    Given a catalog with card navigation removed and card interactions retained
    When the host asks for guidance for available props
    Then the prompt drops navigation instructions and keeps the remaining card guidance

  # S2
  Scenario: Catalog generation requires prop bindings in component guidance
    Given component guidance that names a prop without binding the sentence to it
    When the catalog is generated
    Then generation identifies the unbound reference
```
