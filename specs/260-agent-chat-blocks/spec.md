# Agent Workspace and Chat Welcome patterns

## Derived from

Agent Workspace uses Conversation, Message, Prompt Input, Artifact, Split Panel and Dialog. Chat Welcome uses App Shell navigation, Conversation List, Prompt Input, Page Header and Suggestions. The shell and dialog provide the compact history drawer and artifact sheet.

Messages and artifacts are bounded data. Artifacts accept text or approved charts. On narrow surfaces the artifact is opened on demand to keep focus in the conversation until the person asks to see the result.

| Family | Scenarios | Rationale |
| --- | --- | --- |
| Core behavior | S1, S2 | |
| Keyboard path | S4, S5 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | The existing prompt component owns draft and submit. |
| Theming | S3 | |

## Behavior contract

```gherkin
Feature: Agent Workspace and Chat Welcome patterns
  # S1
  Scenario: An agent workspace pairs the conversation with its output
    Given an Agent Workspace with a response and a chart
    When the host expands the workspace
    Then the response, follow-up prompt and chart artifact are present

  # S2
  Scenario: A new chat offers history and starters
    Given a Chat Welcome page with previous chats
    When the host expands the page
    Then the previous chats, prompt and suggestions are present

  # S3
  Scenario: Agent pages expose named sections
    Given an Agent Workspace and a Chat Welcome page
    When the host renders each page
    Then each has one main heading and accessible named controls

  # S4
  Scenario: Starting from a suggestion edits the draft
    Given a welcome page with a starter prompt
    When the person activates the starter by keyboard
    Then the prompt contains the starter and no message is sent

  # S5
  Scenario: A narrow workspace opens its artifact on request
    Given an Agent Workspace in a narrow surface
    When the person opens the artifact
    Then a named sheet shows the result
```
