# Agent Workspace and Chat Welcome patterns

## Derived from

Agent Workspace uses Conversation, Message, Prompt Input, Artifact, Split Panel and Dialog. The artifact header derives from Artifact and Button, the inset chart from Chart, and the frame from Card. Chat Welcome uses App Shell navigation, Conversation List, Prompt Input, Page Header and Suggestions. The welcome frame derives from Card and its history rows from Conversation List. The shell and dialog provide the compact history drawer and artifact sheet.

Messages and artifacts are bounded data. Artifacts accept text, approved charts or inline sandboxed HTML. Event messages can name a registered glyph and artifacts can carry a source subtitle. Omitting the artifact retains the conversation and prompt. The block uses Artifact's preview-only mode and hides Open inside the sheet. Compact version responses keep the sheet open and return focus to an available version control.

Chat Welcome binds Open for existing chats and uses Conversation List with item management disabled. An embedded App Shell measures its own width for the drawer and leaves the main landmark and skip link to the surrounding page.

| Family | Scenarios | Rationale |
| --- | --- | --- |
| Core behavior | S1, S2, S6, S7, S9, S10, S11, S12 | |
| Keyboard path | S4, S5, S8 | |
| Assistive-tech outcome | S3, S8 | |
| Form participation | N/A | The existing prompt component owns draft and submit. |
| Theming | S3, S9, S10 | |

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

  # S6
  Scenario: Viewing chat history offers opening existing chats
    Given a Chat Welcome history with an existing chat
    When the person opens its history
    Then the chat can be opened and there are no rename, pin or delete controls

  # S7
  Scenario: A workspace artifact offers the content that is available
    Given an artifact with a preview and no source
    When the person views the artifact in the open sheet
    Then the preview is visible and there is no code or open control in the sheet

  # S8
  Scenario: Embedded chat history opens in a narrow region
    Given a Chat Welcome inside a narrow region of an existing page
    When the person opens history
    Then the drawer shows the history and the page has one main landmark

  # S9
  Scenario: A chart result uses one compact artifact surface
    Given a workspace with a chart and dashboard and dismiss actions
    When the host renders the workspace on a wide surface
    Then the chart and its named actions share a single framed artifact
    And the compact plot is 150 pixels high with its title and description accessible

  # S10
  Scenario: Chat welcome frames the history and centered composer
    Given a welcome page with four starters and history
    When the host renders it on a wide surface
    Then the composer is at most 30rem wide and history spans the page height
    And history titles stay on one line

  # S11
  Scenario: Workspace metadata and HTML preview are optional
    Given an artifact with a source subtitle and inline HTML and an event with a glyph
    When the host renders the workspace
    Then the event glyph and subtitle appear and the HTML preview remains sandboxed

  # S12
  Scenario: A dismissed artifact can be removed from a workspace
    Given an open artifact and an unfinished follow-up draft
    When the host returns the workspace without the artifact
    Then the conversation and draft remain and the artifact is absent
```
