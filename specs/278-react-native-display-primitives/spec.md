# React Native display primitives

**Feature** `278-react-native-display-primitives`

These native views follow the existing Kimen display contracts. The app supplies the theme, glyph registrations, loading state and relative navigation. The foundation owns native accessibility preferences.

## Gherkin

```gherkin
Feature: Native display primitives
  Native screens present identities, status and navigation using the app's display settings.

  # S1
  Scenario: A replacement portrait retries after a native image fails
    Given Ana García's avatar has fallen back to "AG" after an image fails
    When the app supplies a replacement portrait URL
    Then the avatar requests the replacement portrait
    And it keeps the accessible name "Ana García"

  # S2
  Scenario: A badge leaves room for larger system text
    Given a badge says "Payment pending"
    When the system text size is set to 200 percent
    Then the badge keeps its complete label
    And the pill can grow with the text

  # S3
  Scenario: The native accessibility tap follows a relative destination
    Given a standalone native link named "Activity" points to "/activity"
    When the reader uses the native accessibility tap on the link
    Then the app receives "/activity" once
    And the link reports one activation

  # S4
  Scenario: The next system motion preference stops an active placeholder
    Given a native placeholder is animating while its region loads
    When the system enables reduced motion
    Then the placeholder becomes static
    And it keeps its reserved dimensions

  # S5
  Scenario: Placement determines a native link's touch target
    Given a link to the catalog is available on screen
    When the app places the link inline in a paragraph
    Then the text span is the touch target
    And the standalone presentation has a target of at least 44 by 44 dp

  # S6
  Scenario: The viewport clips an independently anchored counter
    Given a native counter follows a trigger in a scrolling viewport
    When the trigger scrolls until it touches the viewport edge
    Then the counter is hidden
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S5, S6 | |
| Keyboard path | | Link focus and activation reuse web S3 through the matrix. |
| Assistive-tech outcome | S2, S3 | |
| Form participation | | Display primitives have no form participation. |
| Theming | S4 | |

## Constitution impact

None. Article XII covers the generated contracts, native views and token groups.

## Derived from

The component contracts reuse [019-ki-avatar](../019-ki-avatar/feature.feature), [010-ki-badge](../010-ki-badge/feature.feature), [072-ki-counter](../072-ki-counter/feature.feature), [020-ki-divider](../020-ki-divider/feature.feature), [024-ki-indicator](../024-ki-indicator/feature.feature), [084-ki-skeleton](../084-ki-skeleton/feature.feature), [021-ki-status](../021-ki-status/feature.feature), [090-ki-feature-icon](../090-ki-feature-icon/feature.feature), [070-ki-link](../070-ki-link/feature.feature).

## Native applicability

Rows refer to the web feature linked in each component's native manifest entry. Native tests verify adapted outcomes. Device checks cover real screen-reader output, focus traversal and scaled layout.

### ki-avatar

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Native Image displays the portrait. |
| S2 | Adapted | A native image error reveals the supplied initials. |
| S3 | Adapted | A registered person glyph is the fallback. |
| S4 | Applies | Unknown size uses medium tokens. |
| S5 | Not applicable | The group owns the roster. |
| S6 | Not applicable | The group owns the size override. |
| S7 | Adapted | The visual and its decorations declare no keyboard stop. |
| S8 | Adapted | One accessible image carries the identity name. |
| S9 | Adapted | An unnamed visual hides its descendants from assistive technology. |
| S10 | Not applicable | The group owns visible roster and overflow semantics. |
| S11 | Applies | Material 3 selects the avatar geometry and palette. |
| S12 | Applies | Dark scheme selects the dark palette. |
| S13 | Not applicable | The group owns stack order. |
| S14 | Not applicable | The group owns the cap. |
| S15 | Not applicable | The group owns the cap. |
| S16 | Adapted | Native slots use the logical corner and the themed circular inset. |
| S17 | Adapted | The status has its own accessible image outside the identity visual. |
| S18 | Not applicable | Native Avatar resolves the same size tokens during its initial render. There is no custom-element registration phase. |

### ki-avatar-group

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The avatar owns image loading. |
| S2 | Not applicable | The avatar owns the portrait fallback. |
| S3 | Not applicable | The avatar owns the generic figure. |
| S4 | Adapted | Unknown group size uses medium metrics for members and overflow. |
| S5 | Adapted | Direct native avatars overlap in source order before a textual overflow. |
| S6 | Adapted | The group supplies its size to each native avatar. |
| S7 | Adapted | The stack is a passive native row. |
| S8 | Not applicable | The avatar owns its name. |
| S9 | Not applicable | The avatar owns its decorative semantics. |
| S10 | Adapted | Visible native images and the overflow text are read independently. |
| S11 | Adapted | The theme changes the stack and members through their groups. |
| S12 | Adapted | The dark scheme repaints the group overflow. |
| S13 | Adapted | A native RTL row reverses the reading direction and trailing edge. |
| S14 | Applies | A malformed cap keeps every member visible. |
| S15 | Applies | An omitted cap keeps every member visible. |
| S16 | Adapted | The group's size also governs the member's presence inset. |
| S17 | Adapted | A visible member's status keeps its accessible name. |
| S18 | Not applicable | The scenario is for standalone web avatars before registration. |

### ki-badge

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The text appears in a neutral pill. |
| S2 | Applies | The danger palette supplies the pill and ink. |
| S3 | Applies | Unknown tones use the neutral palette. |
| S4 | Adapted | The pill and its text add no hardware focus stop. |
| S5 | Adapted | Text exposes the label without an interactive role. |
| S6 | Applies | Material 3 supplies palette and metrics. |
| S7 | Applies | Onmars dark supplies the dark palette. |
| S8 | Adapted | Empty content contributes no accessible text. |

### ki-counter

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The shared formatter shows counts including the inclusive cap. |
| S2 | Applies | Zero removes the count. |
| S3 | Adapted | The native avatar places the counter dot at its presence edge. |
| S4 | Applies | An external native counter follows its measured trigger in the viewport overlay and hides at zero intersection. |
| S5 | Adapted | The native counter adds no hardware focus stop. |
| S6 | Adapted | The icon button and avatar own the names and hide the counter. |
| S7 | Adapted | A host may announce the count; the native counter exposes no announcement. |
| S8 | Applies | Native theme overrides repaint the fill and digits. |
| S9 | Adapted | The icon button reserves the count’s intrinsic width at its logical top/end corner, overlapping the control edge while keeping the glyph visible. |
| S10 | Adapted | The native avatar places counts at block-start and inline-end. |
| S11 | Applies | The separator uses its surface token, including host overrides, with an outer border on Android API 24–27. |
| S12 | Applies | The outer separator leaves the dot diameter and host inset intact on Android API 24–27. |

### ki-divider

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The rule stretches in a native column. |
| S2 | Adapted | The rule stretches in a native row. |
| S3 | Applies | An unknown orientation uses the horizontal rule. |
| S4 | Adapted | The decorative native view is not focusable. |
| S5 | Adapted | The rule hides itself from assistive technology. |
| S6 | Applies | Material 3 supplies thickness, ink and spacing. |
| S7 | Applies | Onmars dark supplies the dark ink. |

### ki-indicator

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | One dot per position and one current outline appear. |
| S2 | Adapted | The row updates its native accessible position and current dot. |
| S3 | Applies | The shared normalization clamps to the last position. |
| S4 | Applies | Non-finite current values resolve to the first position. |
| S5 | Applies | An unsupported appearance prop leaves the default dots unchanged. |
| S6 | Adapted | Native reduced motion skips indicator transitions. |
| S7 | Adapted | The graphic and dots do not enter hardware focus traversal. |
| S8 | Adapted | One native image exposes the label and position; dots are decorative. |
| S9 | Applies | Material 3 supplies position geometry and paint. |
| S10 | Applies | Onmars dark supplies dark paint. |
| S11 | Adapted | A native RTL row starts at the right. |

### ki-skeleton

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The line helper normalizes the count and the last line is shorter. |
| S2 | Adapted | Native dp and percentage dimensions size circles and rectangles. |
| S3 | Not applicable | The host owns load timing and reserves the region's layout. |
| S4 | Not applicable | The host owns busy state and fast-load replacement. |
| S5 | Adapted | The decorative views declare no keyboard focus stop. |
| S6 | Adapted | The app exposes its busy region while the placeholder is hidden. |
| S7 | Applies | The native theme supplies the fill and radius. |
| S8 | Adapted | The provider reads reduced motion through the native accessibility API. |
| S9 | Adapted | Increased contrast supplies a visible static border. |
| S10 | Adapted | Logical alignment keeps the short line on the RTL reading edge. |
| S11 | Adapted | Touch density preserves explicit dimensions. |

### ki-status

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Tone selects the dot paint. |
| S3 | Applies | An unknown tone uses neutral paint. |
| S4 | Applies | The ring surrounds the dot. On Android API 24–27 an absolute border follows the ring-width and ring-color tokens. |
| S5 | Adapted | The dot declares no keyboard stop. |
| S6 | Adapted | A single image exposes the status label. |
| S7 | Adapted | The unnamed dot is hidden from assistive technology. |
| S8 | Applies | Material 3 supplies dot and ring tokens. |
| S9 | Applies | Onmars dark supplies dark paint. |
| S10 | Adapted | Native opacity transitions blend paint without changing geometry; reduced motion swaps it immediately. |

### ki-feature-icon

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The medium tile centers its registered glyph. |
| S2 | Applies | Each size controls tile and glyph dimensions. |
| S3 | Applies | Circle keeps the selected dimensions. |
| S4 | Applies | Unknown appearance values resolve to defaults. |
| S5 | Adapted | The native decorative subtree is not focusable. |
| S6 | Adapted | The heading supplies the name and the tile hides its glyph. |
| S7 | Applies | The tile and glyph consume paired surface and ink tokens. |
| S8 | Adapted | Native overrides supply geometry and paint, including projected linear gradients where present. |
| S9 | Adapted | Increased contrast keeps the foreground and border visible. |
| S10 | Adapted | Reduced motion swaps the tone without animation. |
| S11 | Adapted | Logical row placement and centered glyph work in RTL. |
| S12 | Adapted | Native touch density keeps the explicit tile size. |
| S13 | Not applicable | The guarded renderer belongs to the native GenUI lot. |

### ki-link

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The native activation delegates relative routes to the provider and allowed absolute URLs to Linking. |
| S2 | Not applicable | Download, browsing-context and relationship settings belong to a browser. |
| S3 | Adapted | Native focus shows the theme outline and activates through the press path; hardware traversal is device-only. |
| S4 | Adapted | The native link role exposes the content's name. |
| S5 | Adapted | External links render the marker. Standalone links expose the optional hint. Inline links on iOS announce the supplied handoff text at activation. |
| S6 | Adapted | Explicit inline placement uses native Text and inherits paragraph metrics. Styled Android fragments own the same activation as the enclosing link. |
| S7 | Adapted | The hover appearance underlines either placement with a hover-capable pointer. |
| S8 | Applies | Primary and neutral inks follow the theme. |
| S9 | Adapted | Standalone links default to a 44 × 44 dp minimum with either underline value. Explicit inline links use the text span under the WCAG 2.5.8 inline exception. |
| S10 | Adapted | The shared URL scheme policy gates platform navigation; the guarded renderer stays with the GenUI lot. |
| S11 | Adapted | The native glyph slot follows the text before the external marker. |
| S12 | Adapted | The standalone hover state uses themed ink and weight. |
| S13 | Not applicable | Running without JavaScript is an HTML anchor capability. |
| S14 | Applies | A single authored Native KiLink supplies its route and the complete link content. |
| S15 | Applies | The authored link supplies the only focus stop and its themed focus ring. |
| S16 | Applies | Only the authored link contributes a link role and accessible name. |
| S17 | Applies | The authored link uses the normal KiLink theme, with the settings on that link. |
| S18 | Applies | Adding or removing the authored link switches between its destination and the outer fallback. |
