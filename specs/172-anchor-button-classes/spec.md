# Native anchors with Kimen button styles

**Branch** `feat/anchor-button-classes`

**Decision** Approved for 0.7.2 on 2026-11-30.

A navigation call to action such as “Start with your agents” needs a usable
destination and a button appearance as soon as the HTML and CSS are available.
The landing page already uses native links to preserve navigation without
JavaScript. This contract makes that pattern available to consumers.

## Public API

Load `@kimen/tokens/css/anchor-button` alongside the button tokens. The same
stylesheet is available at `@kimen/tokens/css/anchor-button.css`.

- Give an HTML anchor an `href` and set `data-ki-button` to `primary`,
  `secondary`, `tertiary`, `quaternary`, `ghost` or `outline`. Prefer
  `primary`, `secondary`, `quaternary` and `ghost`. The tertiary appearance
  is retained for parity with existing button designs. An empty or
  unrecognized value uses the secondary palette.
- Set `data-ki-size` to `xs`, `sm`, `md`, `lg` or `xl`. The default is `md`.
- Set `data-ki-tone` to `neutral`, `success` or `danger`. Neutral is the default.
  Outline has one palette, as in `ki-button`.
- Plain text supplies the link name. With leading or trailing icons, wrap the
  label in a span for the same spacing as the button's label slot. Direct
  inline SVG and `ki-icon` children use the chosen button size.
- The anchor uses native link behavior, including navigation with Enter. Its
  appearance comes from existing button tokens, including border-inclusive
  padding, state layers and the focus ring. The pressed dip respects reduced
  motion, and forced colors use the system palette. The anchor uses size-token
  geometry, including compact and touch density and the extended pointer target,
  and the same hover, focus and press transitions as the button.
- Disabled, loading and toggle belong to action controls. This stylesheet
  styles navigation links.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S4, S5, S9 | |
| Keyboard path | S2, S5 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | Native links navigate and never participate in form submission. |
| Theming | S6, S7, S8 | |

## Gherkin scenarios

```gherkin
Feature: Native navigation with the Kimen button appearance
  Navigation calls to action retain a destination and a button appearance
  when the page cannot run JavaScript.

  # S1
  Scenario: A call to action navigates without JavaScript
    Given a page with JavaScript disabled and a primary "Start with your agents" link
    When the reader follows the link
    Then the browser opens the destination
    And the link has the primary button appearance before navigation

  # S2
  Scenario: The call to action has one keyboard stop and activates with Enter
    Given a focused "Start with your agents" link between two other links
    When the reader presses Enter
    Then the browser opens the destination
    And the call to action occupies one stop in the page tab order

  # S3
  Scenario: Assistive technology announces the destination link by its label
    Given a button-styled link with a decorative icon and the text "Start with your agents"
    When assistive technology inspects it
    Then it exposes the role link and the name "Start with your agents"

  # S4
  Scenario: The link matches the button for the chosen hierarchy, intent and size
    Given a link and a Kimen button with the same hierarchy, intent, size and text
    When a reader views them
    Then their dimensions, corners, fill, border, ink and typography match
    And the medium size is used when a size is omitted

  # S5
  Scenario: Link feedback matches the button as the reader interacts
    Given a link and a Kimen button with the same appearance
    When the reader focuses, hovers or presses either control
    Then their corresponding focus, hover and pressed appearances match
    And pressing scales each control only when motion is permitted

  # S6
  Scenario: The link follows the active theme and appearance preferences
    Given a link and a Kimen button with the same hierarchy, intent and size
    When the page changes theme, appearance preference or button token values
    Then both update their appearance together

  # S7
  Scenario: The link follows the region's control density
    Given a link and a Kimen button with the same size in a compact or touch region
    When the reader uses a control in that region
    Then the link and button have the same painted height
    And a small link in a touch region can be reached outside its painted box

  # S8
  Scenario: The link follows the button's motion settings
    Given a link and a Kimen button with the same appearance
    When the reader changes their motion preference
    Then both use the same transitions when motion is permitted
    And both update immediately when reduced motion is requested

  # S9
  Scenario: A link with no recognized variant uses the secondary appearance
    Given a button-styled link with an empty or unrecognized variant
    When a reader views the link
    Then the link has the secondary button appearance
```
