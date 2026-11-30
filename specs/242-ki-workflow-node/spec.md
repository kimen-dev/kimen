# Feature Specification: Workflow step card

**Feature branch**: `feat/080-workflow`

## Public contract

Use `step-id` (or native `id`), `type`, `heading`, `status`, `status-text`, `icon`, `x` and `y` on direct children of `ki-workflow`. The default slot can provide the heading as text. `selected` tints a displayed card. The parent owns focus, selection, editing and edge geometry. English default status names are overridable labels. Catalog authors supply an explicit heading and `step-id`. Guarded rendering reserves the native `id` attribute.

## Derived from

| Part | Source |
| --- | --- |
| Card surface, border, corner and padding | `ki-card` surface scale |
| Type glyph | `ki-icon` at the `ki-button` xs icon scale |
| Selected card | `ki-list-item` selected tint and ink with an inset start marker |
| Input and output ports | Circular `ki-status` mark and control outline |
| Status | `ki-status` text, `ki-badge` tone, success icon and running `ki-spinner` |

## API decisions

The HTML heading uses `heading` to avoid the native `title` tooltip. The graph's JavaScript node record retains `title`. The element uses `icon-name` for the glyph, leaving `icon` as the JavaScript graph field. This avoids a collision with the boolean `icon` attribute on `ki-note`. The neutral default glyph is `square-dashed`, which keeps the step glyph independent of the stop control used by `ki-prompt-input`. The workflow reads declarative step data and projects its own interactive cards, so the authored example also reads as static markup before registration.

## Scenario Family Coverage

| Family | Scenarios | N/A justification |
| --- | --- | --- |
| Core behavior | S1 | |
| Keyboard path | N/A | The static card delegates interaction to the workflow. |
| Assistive-tech outcome | S2 | |
| Form participation | N/A | A step is descriptive content. |
| Theming | S3 | |

## Gherkin Scenarios

```gherkin
Feature: Present a workflow step
  Each step shows its type, title, status and connection ports.

  # S1
  Scenario: A step shows its heading and status
    Given an agent step titled "Classify ticket" with status "running"
    When the step is displayed
    Then the step shows its type, title, and readable running status

  # S2
  Scenario: The status can be understood without its indicator
    Given a step with status "done" and status text "Done in 1.2 seconds"
    When the step is displayed
    Then assistive technology can read the status text

  # S3
  Scenario: Step color follows the theme
    Given the author overrides the selected step background token
    When a selected step is displayed
    Then the selected step uses the overridden color
```
