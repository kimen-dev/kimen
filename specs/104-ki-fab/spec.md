# Feature specification · Floating action button

**2026-11-30 founder decision (Y8).** Static navigation uses an authored native anchor. Component registration adds the themed layout and keyboard integration.

**Branch** `feat/401-ki-fab`  
**Issue** #401  
**Sources** Issue #401 and the design system FAB README and preview. The current repository governs token names and conventions.

## User scenarios

The FAB provides the single primary action for a screen, especially on mobile. The default icon-only action stays compact. An extended FAB also presents its label. A fixed FAB can sit in the block-end inline-end corner after the main content in document order. Secondary, destructive, and already-visible primary actions belong in the page's ordinary action controls.

## Gherkin scenarios

```gherkin
Feature: Floating action button
  The primary action of a screen remains easy to reach as an icon or a labeled control.

  # Family: core behavior
  # S1
  Scenario Outline: An icon FAB uses the selected square size
    Given an onmars FAB named "Compose" with a pencil icon and <size>
    When the FAB appears
    Then the icon-only control is <width> pixels square with a <radius> pixel radius

    Examples:
      | size        | width | radius |
      | no size     | 48    | 12     |
      | size "lg"   | 56    | 14     |
      | size "xl"   | 56    | 14     |

  # S2
  Scenario: An extended FAB can use a supplied icon
    Given an extended FAB named "Compose" with a pencil icon name and a supplied plus icon
    When the FAB appears
    Then the plus icon and the text "Compose" are visible in the control in place of the pencil icon

  # S3
  Scenario: Pointer activation bubbles one native click
    Given a FAB named "Compose" on an application page
    When the user clicks the FAB
    Then the application observes one native click from the FAB

  # S4
  Scenario: Scrolling down compacts a focused extended FAB
    Given a focused extended FAB named "Compose" set to collapse on page scroll
    When the user scrolls down the page
    Then the FAB becomes icon-only
    And the same control keeps focus and the name "Compose"

  # S5
  Scenario: Scrolling up restores the extended FAB
    Given a FAB named "Compose" compacted by downward page scrolling
    When the user scrolls up the page
    Then the text "Compose" becomes visible next to the icon

  # S6
  Scenario: The last item can scroll clear of a fixed FAB
    Given a left-to-right page that reserves bottom space for its mobile navigation and fixed "Compose" FAB
    When the user scrolls to the end of the page
    Then the FAB sits above the navigation at the bottom right of the viewport
    And the last content item can be reached above the FAB

  # S15
  Scenario: Turning off scroll collapse restores the label
    Given an extended FAB compacted by downward scrolling
    When the page disables collapse on scroll
    Then the label becomes visible and stays visible during subsequent scrolling

  # Family: keyboard path
  # S7
  Scenario Outline: The action button supports native keyboard activation
    Given the "Compose" FAB is in the sequential focus order
    When the user tabs to it and activates it with <key>
    Then the FAB shows visible focus and the application observes one click

    Examples:
      | key   |
      | Enter |
      | Space |

  # S8
  Scenario: The link FAB has a native destination and supports Enter
    Given a focused FAB link named "Projects" with the destination "#projects"
    When the user presses Enter
    Then the browser navigates to "#projects"

  # Family: assistive-tech outcome
  # S9
  Scenario: The control has a name and a decorative glyph
    Given an icon-only FAB labeled "Compose" with a supplied glyph named "Pencil"
    When assistive technology encounters the FAB
    Then it exposes one button named "Compose" and no separate icon

  # S10
  Scenario: Fixed placement preserves the order of page controls
    Given a page with a fixed "Compose" FAB written after the main content
    When the user traverses the controls with Tab
    Then the FAB follows the controls in the main content

  # Family: theming
  # S11
  Scenario: Theme tokens set the default fill and ink
    Given a theme that changes the low-emphasis primary surface and its paired text color
    When an extended FAB appears with the default variant
    Then its background and text use the replacement colors

  # S12
  Scenario: Fixed placement follows the inline end in right-to-left layouts
    Given a right-to-left page with a fixed "Compose" FAB
    When the FAB appears
    Then the FAB sits at the bottom left of the viewport

  # S13
  Scenario: With reduced motion the change to icon-only is immediate
    Given an extended FAB set to collapse on page scroll and reduced motion is requested
    When the user scrolls down the page
    Then the FAB shows just its icon without a shrink animation

  # S14
  Scenario: Compact density preserves a roomy touch target
    Given a FAB in compact density on a coarse-pointer screen
    When the FAB appears
    Then its target measures at least 56 by 56 pixels

  # S16
  Scenario: Forced colors preserve the control and its focus indication
    Given the "Compose" FAB has keyboard focus
    When the system forces its color palette
    Then the FAB has a visible edge, readable content and a visible focus indicator

  # Family: core behavior
  # S17
  Scenario: Hovering raises and shades the floating action
    Given a floating action at rest
    When the pointer hovers over the action
    Then the action shows its hover fill, layer and elevation

  # S18
  Scenario: Holding the pointer down shows the pressed state
    Given a floating action under the pointer
    When the user holds the action down
    Then the action shows its pressed fill and stronger layer
    And it scales down only when reduced motion is not requested

  # Family: theming
  # S19
  Scenario Outline: Each onmars FAB size matches its button size
    Given an onmars page with an extended FAB in <fab size> and a button in <button size>
    When the controls render
    Then their height, corner radius, glyph size, label size and label weight match

    Examples:
      | fab size     | button size |
      | no size      | size "lg"   |
      | size "lg"    | size "xl"   |
      | size "xl"    | size "xl"   |

  # S20
  Scenario: Material 3 preserves the default FAB geometry
    Given a Material 3 page with a default-size FAB
    When the action renders
    Then its icon-only footprint is 56 pixels square with a 16 pixel radius and a 24 pixel glyph

  # S21
  Scenario: Variant tokens customize the hover and pressed paint
    Given a themed FAB with custom state fills and layers
    When the user interacts with the FAB
    Then the visible state uses the fill and layer for that variant

  # S22
  Scenario: Onmars primary and surface FABs use the button hover fill and floating elevation
    Given an onmars primary or surface FAB at rest with level 2 elevation
    When the pointer hovers over it
    Then it uses the matching button's hover fill and level 3 elevation

  # Family: keyboard path
  # S23
  Scenario: Holding Space gives the focused FAB pressed feedback
    Given a focused FAB button
    When the user holds Space
    Then the FAB shows the pressed layer before activation

  # Family: theming
  # S24
  Scenario: The default onmars FAB keeps its tint one step darker on hover
    Given a light onmars FAB on the default tinted fill at level 2 elevation
    When the pointer hovers over it
    Then the tint stays under the hover layer, one step darker, at level 3 elevation
    And the FAB does not take the neutral secondary button's hover fill

  # S25
  Scenario: The authored link owns navigation
    Given a floating action with a direct link named "Compose"
    When the reader activates the floating action
    Then the authored link opens the compose destination

  # S26
  Scenario: The authored link follows the keyboard path
    Given a floating action with a direct link named "Compose"
    When the reader navigates with the keyboard
    Then Tab reaches the floating link once

  # S27
  Scenario: The authored link exposes its name and state
    Given a floating action with a direct link named "Compose"
    When assistive technology reads the navigation
    Then link "Compose" has the name supplied by the anchor

  # S28
  Scenario: The authored link matches the themed link treatment
    Given a floating action with a direct link named "Compose"
    When the link is displayed in onmars or Material 3
    Then the anchor uses the same floating action appearance as a generated link

  # S29
  Scenario: The authored destination is available before registration
    Given a floating action with a direct link named "Compose"
    When the page loads without JavaScript
    Then the link is readable and available to follow
```

## Scenario family coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1–S6, S15, S17, S18, S25, S29 | |
| Keyboard path | S7, S8, S23, S26 | |
| Assistive-tech outcome | S9, S10, S27 | |
| Form participation | N/A | The action has no form value. Its native button is type="button" and its link navigates. |
| Theming | S11–S14, S16, S19–S22, S24, S28 | |

## Requirements

- Render a native button or an anchor with `href`. Require a descriptive `label`, which remains the accessible name throughout the FAB's life. Expose one native `click` to listeners and the catalog action binding.
- Use the `icon` slot when supplied and `icon-name` otherwise. Treat the glyph as decorative. Show the visible label only in the extended, expanded state.
- Support `md`, `lg` and `xl` (48, 80 and 96 pixels in onmars at the default root size, with 56 pixels for Material 3 md), `primary`, `secondary` and `surface` variants, and `static` or `fixed` placement. Use semantic aliases for fill, text, elevation, geometry, typography and motion. Include optional background-image and backdrop-filter tokens with `none` defaults.
- Opt into document scroll collapse only when both `extended` and `collapse-on-scroll` are set. Collapse on downward movement, expand on upward movement and preserve the control and its focus.
- For fixed placement, keep document order and clear the reserved mobile navigation height and safe-area inset. The page reserves clearance after the last item and uses its own scroll container or viewport scroll padding as appropriate.
- Publish the types, slot and native activation event in the generated API and catalog and generate React, Vue and Angular wrappers. Cover the theme and scheme matrix in discovery-driven visual galleries.

## Interpretation decisions

Each item is an agent's choice, pending founder confirmation.

1. Scroll collapse watches the owner document's viewport. A component starts expanded, bounds scroll positions to the document range, and restores the label when either opt-in is cleared. Nested scroll regions keep their own scrolling behavior.
2. Fixed positioning uses a 16px logical edge offset and an inherited `--ki-fab-mobile-nav-block-size` reservation, which excludes the bottom safe area and defaults to zero. A page with mobile navigation supplies its visible height. The page controls content clearance.
3. A provided decorative icon slot overrides the name fallback. The application registers named Lucide glyphs via the existing per-icon imports. The public CSS parts are `control`, `icon` and `label`.
4. Reduced motion makes the change immediate. Regular motion transitions the label and spacing without replacing the focused native element.
5. Use the current `surface.s1` alias for the raised variant. A coarse pointer retains a 56 px minimum target, including at compact density.
6. Hover raises the control and paints a state layer over its fill and optional imagery. The pressed layer replaces the hover layer and only dips when motion is allowed.
7. A blank `href` uses the button behavior. A nonempty destination uses native link resolution.
8. The MCP server's aggregate raw allowance adds the measured 16,862 bytes. With the same dependencies, commit `f3ce33f` built to 2,622,614 raw bytes and the FAB branch built to 2,639,476 raw bytes. The compressed budgets have headroom.

## Amendment (2026-11-29)

In onmars, the default FAB uses the large button's geometry and label
typography. The large and extra-large FABs share the extra-large button's
56 px footprint, 14 px radius, glyph size and label typography. Onmars
elevation is level 2 at rest and level 3 on hover. Pressing the native
button with Space uses the same feedback as a pointer press, including the
reduced-motion behavior. The geometry in the original size requirement
records the earlier revision.

Founder decision (2026-11-29): the default onmars FAB rests on the tinted
primary fill, so hover keeps that tint and adds the button's hover layer
(one step darker in the light scheme, one step lighter in the dark scheme,
as on ki-button) instead of switching to the neutral secondary button's
hover fill.
Pressing keeps the tint under the pressed layer and the 0.98 dip. The
primary and surface FABs keep the matching button's hover fill (S22, S24).
