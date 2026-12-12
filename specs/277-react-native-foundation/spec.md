# React Native foundation

**Feature** `277-react-native-foundation` · **Status** Draft for founder review

Kimen ships native React trees for Expo Go and bare React Native on the New Architecture (baseline 0.87 and 0.88). The runtime peers are React, React Native and React Native SVG. Components render through native primitives. WebView, Expo DOM components, react-native-web, the web components and the guarded DOM renderer are outside the native boundary.

## Behavior

- Follow `useColorScheme` by default, with light as the fallback when the device supplies no scheme. The nearest provider can explicitly select theme, scheme and density. Changes repaint mounted descendants without remounting them. All four compositions carry the same token keys. Theme overrides are typed and resolve through the same token layer as the default theme.
- Read reduced motion and, where reported, increased contrast, bold text and reduced transparency through the platform's accessibility APIs. Observe changes where available and clean up subscriptions. An unavailable preference has a false fallback. Increased contrast also activates reduced transparency. Reduced motion selects the component's reduced or static treatment. Bold text affects text weight independently of contrast. Leave native font scaling enabled and allow wrapping and layout growth up to 200% without clipping or overlap. Use `I18nManager` for direction and logical start/end placement. Respect assistive technology through native roles, names, states, actions and announcements. Interactive touch targets reach 44 × 44 dp, including usable hit slop.
- The manifest keeps case, enum values, optionality, documentation and defaults from the Stencil contract. `onKi*` callbacks take the typed detail directly. Native views have no browser event or imperative DOM handle. Default slot content maps to `children` when the contract declares it. Named slots are `ReactNode` props, with a reviewed rename for collisions. In `ki-icon-button`, `selected` is state and `selectedSlot` holds the selected glyph. Native activation preserves the React `onClick` name with a zero-argument callback. The web host description maps to `accessibilityHint` on native controls. Reviewed omissions and mappings travel with the manifest. A landed component's actual public props must match the generated contract.
- Reuse the web glyph data per named registration. Use native SVG geometry and theme size, stroke and ink. A standalone unknown glyph is empty. Expose a meaningful glyph with an accessible label and hide decorative glyphs from the accessibility tree.
- Use the existing portable helper for each platform-neutral rule. The allowlist and its transitive graph must remain DOM-free. The later renderer must validate against the neutral catalog and fail closed for unimplemented tags, with action delivery and URL policy reused.

## Gherkin

```gherkin
Feature: Kimen React Native foundation
  Apps can use the same component contract and theme on native screens.

  # S1
  Scenario: A native component exposes the reviewed web contract
    Given a native toggle whose web contract names the new selection in its change notification
    When an app reads the native contract
    Then the change callback exposes the selection as a boolean
    And the reviewed browser-only members are absent

  # S2
  Scenario: An incomplete native component cannot enter the public inventory
    Given a native button has been declared available
    When its component or public props drift from the reviewed contract
    Then the native inventory check fails

  # S3
  Scenario: A device scheme selects the matching theme
    Given an app follows the device scheme for Material 3
    When the device requests dark appearance
    Then the app receives the Material 3 dark token composition

  # S4
  Scenario: An explicit scheme takes precedence
    Given an app requests light appearance while its device requests dark
    When the app selects its theme
    Then the app receives its light token composition

  # S5
  Scenario: Increased contrast also reduces transparency
    Given the device requests increased contrast
    When the app selects its theme
    Then the contrast and reduced-transparency values apply together

  # S6
  Scenario: Accessibility preferences remain independent
    Given the device requests reduced motion, bold text and larger text
    When an app reads its display preferences
    Then reduced motion and bold text are enabled
    And the app receives the device text scale

  # S8
  Scenario: Applications select named glyphs
    Given an app has registered its close glyph
    When the app requests a glyph by name
    Then the registered close geometry is available
    And an unknown name has no geometry

  # S9
  Scenario: Native components share portable logic
    Given an existing helper has a native consumer
    When a browser dependency enters that helper's import graph
    Then the shared-logic check fails

  # S10
  Scenario: A button needs the loading theme only while it loads
    Given an app supplies the button theme without the loading indicator theme
    When the app shows a button that is not loading
    Then the button renders
    And a loading button still names the missing loading theme

  # S11
  Scenario: Automation finds every native component
    Given an app gives a native component a test identifier
    When an automation tool looks the identifier up
    Then it finds the component's outermost native view
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S8, S9, S11 | |
| Keyboard path | | The pilot matrices cover button activation. Directional traversal belongs to the first group lot. |
| Assistive-tech outcome | S5, S6 | |
| Form participation | | The foundation has no form owner. Native form integration belongs to the forms lot. |
| Theming | S3, S4, S5, S10 | |

## Constitution impact

None. Article XII and the companion clauses in the founder-authorized v2.1.0 digest (PR #731) cover this work. The native budget measurements and public inventory are reviewed under that amendment.

## Derived from

The pilot uses [002 ki-button](../002-ki-button/feature.feature), [022 ki-icon-button](../022-ki-icon-button/feature.feature), [069 ki-icon](../069-ki-icon/feature.feature) and [071 ki-spinner](../071-ki-spinner/feature.feature), plus [046 button loading](../046-button-loading/feature.feature) for both buttons. Theme behavior follows [001 tokens](../001-tokens-theming/feature.feature) and [043 contrast](../043-contrast-more/feature.feature), [044 transparency](../044-reduced-transparency/feature.feature) and [045 density](../045-density/feature.feature). The wave plan names the contract for each remaining tag.

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

Each row preserves the source S-ID. Adapted rows test the native observable outcome. Device-only parts such as hardware focus traversal require verification on iOS and Android before publication.

### ki-icon

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Draw registered geometry and update it when the application changes the name. |
| S2 | Adapted | Keep static SVG out of hardware focus traversal. |
| S3 | Applies | Expose a name only for meaningful icons. |
| S4 | Applies | A named field beside a passive icon is the only submitted value. |
| S5 | Adapted | Use themed stroke width and inherited ink and size from a native parent. |
| S6 | Applies | Spec 294 rejects unavailable glyphs and reports their names before drawing. |
| S7 | Applies | Expose no accessible image or asset request for an unknown name. |
| S8 | Not applicable | The A2UI DOM adapter is outside the native pilot. |
| S9 | Adapted | Preserve geometry under dark appearance, contrast, transparency and reduced-motion preferences. |
| S10 | Adapted | A production bundle selecting one glyph contains that registration and no other glyphs. |
| S11 | Applies | Spec 294 rejects actions attached to a passive icon. |
| S12 | Applies | Native gallery fixtures verify meaningful and decorative glyphs, sizes and ink in both schemes of onmars and Material 3. Native device observations are recorded in the [gallery checklist](../295-react-native-expo-gallery/spec.md#gherkin). |
| S13 | Not applicable | The MCP web surface and server are outside the pilot. |
| S14 | Adapted | Spec 294 exposes only the glyphs both registered and selected by the native host. Its generated inventory separately lists the native catalog tags. |
| S15 | Adapted | Render the glyph at its native parent slot’s constrained size. |
| S16 | Not applicable | Native has no on-demand glyph loader: the application imports each glyph with the screen that names it (S10), and the icon reads the registry when it renders. |
| S17 | Not applicable | The warning serves pages whose loader imports glyphs late. Native imports glyphs statically, and an unknown name draws nothing (S7). |
| S18 | Adapted | As in S14, spec 294 exposes only the glyphs the native host selected; no loader adds glyphs to the surface. |

### ki-spinner

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Draw the chosen ring size while the activity label remains available to assistive technology. |
| S2 | Applies | Dots can show the activity label. |
| S3 | Applies | Unknown presentation falls back to the default ring. |
| S4 | Adapted | Keep the activity out of hardware focus traversal. |
| S5 | Adapted | Announce once through the platform live content API. |
| S6 | Adapted | Revealing the text preserves the original announcement count. |
| S7 | Adapted | Override track and indicator in the native theme. |
| S8 | Applies | Reduced motion slows the ring and stops the dots. |
| S9 | Adapted | In RTL the graphic sits to the right of the label in logical reading order. |
| S10 | Adapted | Touch density retains a 16 dp small ring. |
| S11 | Adapted | In increased contrast both ring segments and all three dots remain visible and distinguishable. |
| S12 | Applies | The visible status uses the active theme body weight. |

### ki-button

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Press or accessibility activation invokes onClick once. |
| S2 | Applies | Unavailable actions never run. |
| S3 | Adapted | Reach the button and show focus on platforms with hardware focus support. |
| S4 | Adapted | Hardware or accessibility activation uses the press path. |
| S5 | Applies | Expose a named button. |
| S6 | Applies | Expose unavailable state. |
| S7 | Applies | Activating an explicit submit action validates and submits KiForm with the named submitter value. |
| S8 | Applies | The regular action runs without submitting the enclosing KiForm. |
| S9 | Adapted | A second native theme changes paint. |
| S10 | Adapted | Explicit dark scheme changes paint. |
| S11 | Applies | Unknown appearance falls back to defaults. |
| S12 | Applies | Activating a reset action restores uncontrolled field defaults. |
| S13 | Adapted | Position content with native start/end semantics. |
| S14 | Adapted | Expose the supplied accessibilityHint. |
| S40 | Adapted | Expose iOS expanded state and a removable Android disclosure action that works with plain or composed names. The Android action names the operation and the trigger when its name is known. The provider can localize the action and announces the committed state after a transition. Loading adds a busy status while retaining disclosure. HTML IDREF relations and panel lifecycle are web-only. |
| S15 | Adapted | Theme keeps the smallest text at least 12 dp before scaling. |
| S16 | Applies | Tertiary keeps its onmars alias. |
| S17 | Applies | Development warns for the deprecated enum. |
| S18 | Not applicable | Native catalog is a later lot. |
| S19 | Applies | Toggle retains selection and reports the change. |
| S20 | Adapted | Give the action link semantics. A destination takes precedence over disclosure. Absolute HTTP(S) uses Linking and /start or #start reaches the provider’s host router callback. |
| S21 | Applies | Disabled links cannot open a destination. |
| S22 | Adapted | Hardware or accessibility activation follows the same routing path for /start and #start as touch. |
| S23 | Applies | Expose the link name and role. |
| S24 | Applies | The destination link routes without submitting the enclosing KiForm. |
| S25 | Adapted | Native tokens style the link presentation. |
| S26 | Adapted | Alignment themes position content at logical start. |
| S27 | Adapted | With native pointer delivery enabled, an enabled outline action changes its paint on pointer hover. |
| S28 | Adapted | With native pointer delivery enabled, every unselected variant paints on pointer hover. |
| S29 | Adapted | With native pointer delivery enabled, selected toggles preserve their selection surface on hover. |
| S30 | Adapted | With native pointer delivery enabled, outline hover uses the configured background, foreground and border. |
| S31 | Adapted | Theme override changes the selected outline ink. |
| S32 | Adapted | With native pointer delivery enabled, an unselected non-outline toggle uses the configured hover wash. |
| S33 | Adapted | Theme glyph context sets the slot icon size. |
| S34 | Adapted | Overriding the glyph-size token resizes it. |
| S35 | Adapted | A supported theme layout value stretches both native action modes. |
| S36 | Applies | Pressed paint follows variant and tone. |
| S37 | Applies | Disabled paint follows tone. |
| S38 | Adapted | Set Compact density and system text size to 200% for the extra-small button. Compare its visible height with the space it occupies and verify its 44 dp touch target. |
| S39 | Adapted | After a rejected activation, the next proposal still starts at the same checked state. The host can accept it by writing selected. Native toggles have no HTML form owner. |

### ki-icon-button

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Press or accessibility activation invokes onClick once. |
| S2 | Applies | Unavailable actions never run. |
| S3 | Applies | Unknown appearance falls back to defaults. |
| S4 | Adapted | Hardware focus is visible where the platform supports it. |
| S5 | Adapted | Hardware or accessibility activation uses the press path. |
| S6 | Applies | Expose the named button with decorative glyph content. |
| S7 | Applies | Expose unavailable state. |
| S8 | Adapted | Map the description to an accessibility hint. |
| S9 | Applies | The icon action runs without submitting the enclosing KiForm. |
| S10 | Adapted | A second native theme changes paint. |
| S11 | Adapted | An explicit dark scheme changes paint. |
| S12 | Adapted | Updating accessibilityHint replaces the previous hint. |
| S13 | Adapted | Removing accessibilityHint removes it from the view. |
| S14 | Adapted | Exclude disabled controls from hardware focus where supported. |
| S15 | Applies | Tertiary keeps its onmars alias. |
| S16 | Applies | Development warns for the deprecated enum. |
| S17 | Not applicable | Native catalog is a later lot. |
| S19 | Applies | Toggle keeps selection and emits the change once. |
| S20 | Adapted | Expose explicit false for optional pressed state and iOS expanded state. Android uses a removable action naming the applicable operation and the button. Loading keeps the iOS disclosure state. Android announces the committed change when the action becomes available again. Clear the fields or action when the props stop applying. |
| S21 | Adapted | With native pointer delivery enabled, every unselected icon toggle variant paints on pointer hover. |
| S22 | Adapted | With native pointer delivery enabled, selected icon toggles preserve their selection surface on hover. |
| S23 | Adapted | With native pointer delivery enabled, outline hover uses the configured background, icon foreground and border. |
| S24 | Adapted | Theme override changes the selected outline ink. |
| S25 | Adapted | With native pointer delivery enabled, an unselected non-outline icon toggle uses the configured hover wash. |
| S26 | Adapted | Size tokens set the native glyph diameter. |
| S27 | Adapted | Override the shared glyph-size token in both selections. |
| S28 | Adapted | With native pointer delivery enabled, an enabled outline icon action changes its paint on pointer hover. |
| S29 | Applies | Disabled paint follows tone. |
| S30 | Applies | Holding uses the shared pressed palette. |

### ki-button loading

[046 button loading](../046-button-loading/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Retain the content geometry and center a replacement ring. |
| S2 | Adapted | Use the per-size spinner diameter in dp. |
| S3 | Adapted | Retain geometry in RTL and compact density. |
| S4 | Adapted | Restore content and activation when loading ends. |
| S5 | Adapted | Disabled appearance and focus exclusion take precedence. Show no ring and announce no loading. |
| S6 | Adapted | Claim touches while loading and block activation on both the control and its containing action. |
| S7 | Adapted | Block hardware and accessibility activation during loading while retaining focus. |
| S8 | Adapted | Remain in native hardware focus order where supported and keep the focus indicator during loading. |
| S9 | Applies | A loading submit action retains focus and cannot submit the form. |
| S10 | Applies | A loading reset action retains focus and cannot reset the fields. |
| S11 | Applies | Keep the focused control enabled on Android and announce its busy state. iOS reports the unavailable trait without removing hardware focus. |
| S12 | Adapted | Announce the default label once at the loading transition while retaining focus. |
| S13 | Adapted | Announce the supplied localized loading label. |
| S14 | Adapted | Start continuous ring animation when motion is enabled. |
| S15 | Adapted | Draw a stationary ring under reduced motion. |
| S16 | Adapted | Keep size and render the indicator legibly across the four native palettes, with accessible busy state. |
| S17 | Adapted | Paint the indicator in the button foreground. |
| S18 | Adapted | Use the overridden component spinner-size token. |
| S19 | Applies | The loading ring uses the primary button ink in increased contrast. |

### ki-icon-button loading

[046 button loading](../046-button-loading/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Retain the content geometry and center a replacement ring. |
| S2 | Adapted | Use the per-size spinner diameter in dp. |
| S3 | Applies | Keep the original surface dimensions and center the ring in compact density and in RTL. |
| S4 | Applies | Restore the original glyph and activation and clear busy state when loading ends. |
| S5 | Applies | Keep disabled paint and the glyph. Suppress the loading ring, announcement and activation. |
| S6 | Adapted | Claim touches while loading and block activation on both the control and its containing action. |
| S7 | Adapted | Block hardware and accessibility activation during loading while retaining focus. |
| S8 | Adapted | Remain in native hardware focus order where supported and keep the focus indicator during loading. |
| S9 | Applies | A loading submit action retains focus and cannot submit the form. |
| S10 | Applies | A loading reset action retains focus and cannot reset the fields. |
| S11 | Applies | Keep the focused control enabled on Android and announce its busy state. iOS reports the unavailable trait without removing hardware focus. |
| S12 | Adapted | Announce the default label once at the loading transition while retaining focus. |
| S13 | Adapted | Announce the supplied localized loading label. |
| S14 | Applies | Start continuous ring rotation when motion is enabled. |
| S15 | Adapted | Draw a stationary ring under reduced motion. |
| S16 | Adapted | Keep size and render the indicator legibly across the four native palettes, with accessible busy state. |
| S17 | Applies | Paint the loading ring in the icon button foreground ink. |
| S18 | Adapted | Use the overridden component spinner-size token. |
| S19 | Applies | The loading ring uses the primary icon-button ink in increased contrast. |

## Excluded web and desktop surfaces

The initial exclusions retain the founder’s list. Animation scenes stay in their published web package.

| Tag | Reason |
| --- | --- |
| `ki-app-shell` | Desktop shell and breakpoint orchestration. |
| `ki-sidebar` | Desktop rail and panel contract. |
| `ki-sidebar-group` | Requires the desktop sidebar owner. |
| `ki-sidebar-item` | Requires the desktop sidebar owner. |
| `ki-top-nav` | Desktop header navigation with overflow measurement. |
| `ki-command-palette` | Desktop shortcut and command window interaction. |
| `ki-command` | Requires the command palette owner. |
| `ki-kbd` | Browser/desktop keycap conventions. |
| `ki-split-panel` | Pointer-resized desktop panes. |
| `ki-toc` | Document headings, fragments and scroll-spy. |
| `ki-terminal` | Desktop terminal presentation and interaction. |
| `ki-rich-text-editor` | Browser selection and contenteditable. |
| `ki-code-input` | Browser code editing, selection and keyboard handling. |
| `ki-diff` | Desktop code diff presentation and navigation. |
| `ki-stack-trace` | Developer-oriented desktop trace inspection. |
| `ki-json-viewer` | Developer-oriented desktop object inspection. |
| `ki-file-tree` | Desktop file browser hierarchy and interaction. |
| `ki-data-table` | Desktop column, sorting and pagination composition. |
| `ki-tour` | Browser document targeting and positioning. |
| `ki-tour-step` | Requires the web tour owner and its targets. |
| `ki-lightbox` | Web lightbox and browser media ownership. |
| `ki-lightbox-item` | Requires the web lightbox owner. |
| `ki-scroller` | Mouse wheel and grab-to-scroll enhancer. |
| `ki-board` | Desktop multi-column drag and drop. |
| `ki-board-column` | Requires the desktop board owner. |
| `ki-board-card` | Requires the desktop board owner. |
| `ki-workflow` | Desktop workflow board and editing gestures. |
| `ki-workflow-node` | Requires the workflow owner and its wiring model. |
| `ki-diagram` | Desktop diagram viewport and interaction. |
| `ki-color-picker` | Web color picking and eyedropper contract. |
| `ki-file-upload` | Browser files, drop targets and upload integration. |
| `ki-audio` | Playback needs a host media implementation or another native module. |
| `ki-video` | Playback needs a host media implementation or another native module. |
| `ki-voice-input` | Microphone capture requires a host or another native module. |
| `ki-artifact` | Sandboxed browser previews and desktop artifact workbench. |
| `ki-writing-assistant` | Desktop editor orchestration. |
| `ki-test-results` | Developer-oriented desktop result inspection. |
| `@kimen/animation` scenes | Browser player and scene rendering are outside this native library. |

## Wave plan

The four pilots are foundation scope. The next six lots can work in separate worktrees after the pilot patterns land. Direct helper names refer to a sibling source file or the elements utilities directory. A portable portion needs a sibling extraction if its no-DOM check fails. Estimates count only reusable logic embedded in the current TSX and exclude native layout, focus, event and rendering work. A dash in the extraction column means no extraction is planned. Host callbacks cover the listed external capabilities. Each agent verifies the estimate and checks its import graph before implementation.

### Handoffs

Display, forms primitives, overlay primitives, navigation primitives, AI leaf views and data leaf views can start after 277. Land display primitives and the overlay menu before the Display lot’s user menu. Forms lands field controls before the Navigation lot’s wizard and before AI’s prompt input. Land native menu and inputs before AI’s conversation list. Data and time lands calendar/date helpers before date-picker and time-input composites. Overlays lands Modal, focus restoration and anchoring before forms select/combobox and the navigation and AI disclosure consumers. A dependent composite waits for those published entries through the merge queue. Native GenUI waits for its mapped component lots, and gallery/docs follows the public entries it demonstrates.

### Wave acceptance items

Each owning lot reviews and tests the following behavior before exporting the component contract.

- **Forms · `ki-form` (217 S1)** — Submit a file from an authored field and a file among repeated values under the same name. The host’s `onKiSubmit` receives portable file descriptors alongside scalar values, with the original MIME type and byte size.
- **Navigation · `ki-wizard` (218 S6)** — Finish with files supplied by validated steps, including a repeated field. The host’s `onKiFinish` receives the aggregated file descriptors with their MIME types and byte sizes intact. Coordinate the payload with Forms.
- **AI · `ki-prompt-input` (116 S1, S3, S4)** — Attach a CSV at `maxSize` and try one byte over. The picker supplies the byte size needed for the limit. The accepted file retains that size in `onKiSubmit`. The oversized file is rejected with the size feedback.
- **Forms · `ki-checkbox-group` (077 S1, S11)** — Initialize a Regions group with Europe checked. Omitting `value` preserves Europe as the initial selection. Passing an explicit `[]` clears it. Test each case with checked children.
- **Navigation · `ki-tree` (122 S2, S3)** — Select `index` rows in separate branches and verify the host can tell the selected items apart by stable, tree-wide identities.
- **Navigation · `ki-tree-item` (122 S1, S4)** — Expand, collapse and request lazy children for `index` rows in separate branches. Give the host the same documented, tree-wide item identity used by the selection callback so each event resolves to the intended row. React’s sibling-scoped JSX `key` alone does not provide that identity.

### Display

| Component | Reused web spec | Existing pure modules | TSX logic to extract | Native mapping and host capability |
| --- | --- | --- | --- | --- |
| `ki-avatar` | [019-ki-avatar](../019-ki-avatar/feature.feature) | — | Initials and fallback selection (~15) | Image with initials fallback |
| `ki-avatar-group` | [019-ki-avatar](../019-ki-avatar/feature.feature) | — | Visible roster and overflow cap (~20) | Horizontal overlapping avatars |
| `ki-badge` | [010-ki-badge](../010-ki-badge/feature.feature) | — | — | Sized Text badge |
| `ki-card` | [009-ki-card](../009-ki-card/feature.feature) | — | Activation policy (~15) | View or Pressable with composed content |
| `ki-counter` | [072-ki-counter](../072-ki-counter/feature.feature) | ki-counter.count | — | Inline count and capped display |
| `ki-description` | [189-ki-description-list](../189-ki-description-list/feature.feature) | — | — | Text label/value item |
| `ki-description-list` | [189-ki-description-list](../189-ki-description-list/feature.feature) | — | Row flow decisions (~10) | Logical View rows |
| `ki-divider` | [020-ki-divider](../020-ki-divider/feature.feature) | — | — | Themed horizontal or vertical rule |
| `ki-empty-state` | [087-ki-empty-state](../087-ki-empty-state/feature.feature) | icon-registry | — | Labeled content and actions |
| `ki-feature-icon` | [090-ki-feature-icon](../090-ki-feature-icon/feature.feature) | icon-registry | — | Themed glyph container |
| `ki-image` | [076-ki-image](../076-ki-image/feature.feature) | url-scheme | Source/fallback selection (~20) | Native Image with host-owned enlargement |
| `ki-indicator` | [024-ki-indicator](../024-ki-indicator/feature.feature) | — | Index and count normalization (~25) | Accessible page indicators |
| `ki-link` | [070-ki-link](../070-ki-link/feature.feature) | url-scheme | Destination/current state (~15) | Native Linking with URL policy |
| `ki-list` | [016-ki-list](../016-ki-list/feature.feature) | keyboard-intent, roving-focus, typeahead | Selection transition (~25) | FlatList or View with host values |
| `ki-list-item` | [016-ki-list](../016-ki-list/feature.feature) + [107-interactive-list](../107-interactive-list/feature.feature) | list-item-content (portable portion) | Selection and action policy (~25) | Pressable row with accessory slots |
| `ki-note` | [073-ki-note](../073-ki-note/feature.feature) | ki-note.icons | — | Text callout with decorative glyph |
| `ki-qr` | [026-ki-qr](../026-ki-qr/feature.feature) | qr-encoder | — | SVG rectangles, host handles sharing |
| `ki-skeleton` | [084-ki-skeleton](../084-ki-skeleton/feature.feature) | normalize-lines | — | Animated placeholder with reduced-motion treatment |
| `ki-stat` | [088-ki-stat](../088-ki-stat/feature.feature) | ki-stat.presentation | — | Text metric and trend |
| `ki-status` | [021-ki-status](../021-ki-status/feature.feature) | — | — | Accessible status text and tone mark |
| `ki-user-menu` | [197-ki-user-menu](../197-ki-user-menu/feature.feature) | typeahead, keyboard-intent | Trigger/item transition (~20) | Profile trigger and native menu |


### Forms

| Component | Reused web spec | Existing pure modules | TSX logic to extract | Native mapping and host capability |
| --- | --- | --- | --- | --- |
| `ki-checkbox` | [006-ki-checkbox](../006-ki-checkbox/feature.feature) | — | Tri-state interaction transitions (~25) | Pressable with checked or mixed state |
| `ki-checkbox-group` | [077-ki-checkbox-group](../077-ki-checkbox-group/feature.feature) | — | Selected set and validity (~35) | Host-owned selection group |
| `ki-chip` | [075-ki-chip](../075-ki-chip/feature.feature) | keyboard-intent | Remove and activation guards (~20) | Pressable pill with separate remove action |
| `ki-chip-group` | [075-ki-chip](../075-ki-chip/feature.feature) | ki-chip-group.keyboard (audit boundary) | Reorder and removal rules (~35) | GestureResponder or accessibility reorder actions |
| `ki-combobox` | [095-ki-combobox](../095-ki-combobox/feature.feature) | ki-combobox.options (split if DOM types remain), typeahead | Query/highlight/commit policy (~45) | TextInput with modal suggestions |
| `ki-filter-bar` | [224-ki-filter-bar](../224-ki-filter-bar/feature.feature) | ki-filter-bar.state | — | Horizontal chip list with modal picker |
| `ki-form` | [217-ki-form](../217-ki-form/feature.feature) | ki-form.schema, ki-form.validation (portable portions) | Validation ordering and aggregate validity (~35) | Native context or host-owned form state |
| `ki-input` | [003-ki-input](../003-ki-input/feature.feature) | field-count | Required/value and error priority (~25) | TextInput with label, hint and message |
| `ki-number-input` | [091-ki-number-input](../091-ki-number-input/feature.feature) | ki-number-input.numeric | Step/commit and range transitions (~35) | TextInput and increment/decrement actions |
| `ki-option` | [005-ki-select](../005-ki-select/feature.feature) | — | — | Select row rendered by native owner |
| `ki-radio` | [007-ki-radio-group](../007-ki-radio-group/feature.feature) | — | — | Radio row with exposed selection state |
| `ki-radio-group` | [007-ki-radio-group](../007-ki-radio-group/feature.feature) | roving-focus, ki-radio-group.keyboard (audit boundary) | Selection reconciliation (~35) | Native selection group |
| `ki-rating` | [120-ki-rating](../120-ki-rating/feature.feature) | ki-rating.scale, ki-rating.glyph | Draft/commit state (~20) | Glyph row and adjustable accessibility actions |
| `ki-search` | [099-ki-search](../099-ki-search/feature.feature) | ki-search.text | Suggestion request/commit state (~35) | TextInput and native suggestions |
| `ki-search-suggestion` | [099-ki-search](../099-ki-search/feature.feature) | — | — | Labeled option row |
| `ki-segment` | [082-ki-segmented-control](../082-ki-segmented-control/feature.feature) | — | — | Pressable selected segment |
| `ki-segmented-control` | [082-ki-segmented-control](../082-ki-segmented-control/feature.feature) | ki-segmented-control.selection, keyboard-intent, roving-focus | — | Group with selected state |
| `ki-select` | [005-ki-select](../005-ki-select/feature.feature) | typeahead, ki-select.keyboard (portable portion) | Selection reconciliation (~45) | Modal list |
| `ki-slider` | [102-ki-slider](../102-ki-slider/feature.feature) | ki-slider.math | Drag/commit transitions (~35) | GestureResponder and adjustable actions |
| `ki-switch` | [008-ki-switch](../008-ki-switch/feature.feature) | — | Checked transition/guards (~15) | Native Switch with context state |
| `ki-textarea` | [004-ki-textarea](../004-ki-textarea/feature.feature) | field-count | Counter and message priority (~20) | Multiline TextInput |

### Overlays and feedback

| Component | Reused web spec | Existing pure modules | TSX logic to extract | Native mapping and host capability |
| --- | --- | --- | --- | --- |
| `ki-alert` | [011-ki-alert](../011-ki-alert/feature.feature) | ki-alert.tone | — | Live status and dismiss action |
| `ki-confirmation` | [098-ki-confirmation](../098-ki-confirmation/feature.feature) | ki-confirmation.request (portable portion) | Pending/dismiss transition (~20) | Modal confirmation with host actions |
| `ki-dialog` | [012-ki-dialog](../012-ki-dialog/feature.feature) | — | Open/dismiss intent policy (~25) | Native Modal with hardware back support |
| `ki-drawer` | [103-ki-drawer](../103-ki-drawer/feature.feature) | ki-drawer.gesture (portable portion) | Snap/dismiss decision (~20) | Modal bottom sheet with native gestures |
| `ki-fab` | [104-ki-fab](../104-ki-fab/feature.feature) | — | Scroll direction or threshold policy (~15) | Positioned Pressable, host supplies safe-area inset |
| `ki-fab-menu` | [128-ki-fab-menu](../128-ki-fab-menu/feature.feature) | ki-fab-menu.actions (portable portion), keyboard-intent | Activation policy (~15) | Modal action list |
| `ki-fab-menu-item` | [128-ki-fab-menu](../128-ki-fab-menu/feature.feature) | ki-fab-menu.actions (portable portion) | — | Accessible menu action row |
| `ki-menu` | [081-ki-menu](../081-ki-menu/feature.feature) | typeahead, keyboard-intent, ki-menu.keyboard (portable portion) | Close and item activation rules (~30) | Modal or anchored native list |
| `ki-menu-group` | [081-ki-menu](../081-ki-menu/feature.feature) | — | — | Labeled action group |
| `ki-menu-item` | [081-ki-menu](../081-ki-menu/feature.feature) | — | — | Pressable action with state |
| `ki-notification` | [198-ki-notification-center](../198-ki-notification-center/feature.feature) | — | — | Accessible notification row |
| `ki-notification-center` | [198-ki-notification-center](../198-ki-notification-center/feature.feature) | — | Read-state reconciliation (~35) | Modal grouped feed |
| `ki-popover` | [080-ki-popover](../080-ki-popover/feature.feature) | ki-popover.placement, anchored-overlay-position (portable portion) | Dismiss intent (~15) | View measurement and Modal backplane |
| `ki-progress` | [015-ki-progress](../015-ki-progress/feature.feature) | ki-progress.math | — | Progressbar with native animated track |
| `ki-show-more` | [190-ki-show-more](../190-ki-show-more/feature.feature) | — | Expansion state (~15) | Expandable View with native disclosure action |
| `ki-toast` | [049-ki-toast](../049-ki-toast/feature.feature) | ki-toast.timing | Timer lifecycle and pause policy (~25) | Announced animated toast |
| `ki-toaster` | [049-ki-toast](../049-ki-toast/feature.feature) | ki-toaster.queue | — | Host outlet with queued announcements |
| `ki-tooltip` | [013-ki-tooltip](../013-ki-tooltip/feature.feature) | ki-tooltip.delay, ki-tooltip.rich-text (portable portion) | Trigger eligibility (~20) | Long press and accessible hint |

### Navigation and structure

| Component | Reused web spec | Existing pure modules | TSX logic to extract | Native mapping and host capability |
| --- | --- | --- | --- | --- |
| `ki-accordion` | [085-ki-details](../085-ki-details/feature.feature) | — | Single-open state (~15) | Native disclosure group |
| `ki-breadcrumb` | [096-ki-breadcrumb](../096-ki-breadcrumb/feature.feature) | ki-breadcrumb.layout, typeahead, roving-focus | Overflow selection (~15) | Logical linked trail with overflow modal |
| `ki-breadcrumb-item` | [096-ki-breadcrumb](../096-ki-breadcrumb/feature.feature) | — | — | Native link or current location text |
| `ki-button-group` | [083-ki-button-group](../083-ki-button-group/feature.feature) | keyboard-intent, roving-focus | Press policy (~20) | Logical group of native buttons |
| `ki-carousel` | [123-ki-carousel](../123-ki-carousel/feature.feature) | ki-carousel.position | Index/loop/autoplay transitions (~45) | Paged ScrollView |
| `ki-carousel-item` | [123-ki-carousel](../123-ki-carousel/feature.feature) | — | — | Native page with accessible name |
| `ki-details` | [085-ki-details](../085-ki-details/feature.feature) | — | Toggle and group request (~15) | Accessible native disclosure |
| `ki-grid` | [074-ki-stack-grid](../074-ki-stack-grid/feature.feature) | layout-gap, ki-grid.columns | — | Flex wrapping with measured columns |
| `ki-mobile-nav` | [119-ki-mobile-nav](../119-ki-mobile-nav/feature.feature) | ki-mobile-nav.keyboard (portable portion), keyboard-intent | Active destination policy (~15) | Bottom tab bar with host-owned routing and safe-area insets |
| `ki-mobile-nav-item` | [119-ki-mobile-nav](../119-ki-mobile-nav/feature.feature) | ki-counter.count | — | Native tab item with badge |
| `ki-page-header` | [191-ki-page-header](../191-ki-page-header/feature.feature) | — | — | Native heading, subtitle and action slots |
| `ki-stack` | [074-ki-stack-grid](../074-ki-stack-grid/feature.feature) | layout-gap | — | Logical flex stack |
| `ki-step` | [092-ki-stepper](../092-ki-stepper/feature.feature) | — | — | Native step descriptor and label |
| `ki-stepper` | [092-ki-stepper](../092-ki-stepper/feature.feature) | ki-stepper.state | Navigation guards (~20) | Step group with progress and actions |
| `ki-tab` | [014-ki-tabs](../014-ki-tabs/feature.feature) + [113-tabs-variants](../113-tabs-variants/feature.feature) | — | — | Accessible tab Pressable |
| `ki-tab-panel` | [014-ki-tabs](../014-ki-tabs/feature.feature) + [113-tabs-variants](../113-tabs-variants/feature.feature) | — | — | Native panel controlled by tabs |
| `ki-tabs` | [014-ki-tabs](../014-ki-tabs/feature.feature) | ki-tabs.selection, ki-tabs.presentation, roving-focus | Close and active state (~35) | Tablist and panels |
| `ki-toolbar` | [111-ki-toolbar](../111-ki-toolbar/feature.feature) | ki-toolbar.layout, keyboard-intent, roving-focus | Overflow behavior (~20) | Horizontal logical toolbar |
| `ki-tree` | [122-ki-tree](../122-ki-tree/feature.feature) | ki-tree.selection, typeahead, roving-focus | Expansion/check reconciliation (~40) | Flattened accessible native list |
| `ki-tree-item` | [122-ki-tree](../122-ki-tree/feature.feature) | — | — | Accessible row with nesting and expansion |
| `ki-wizard` | [218-ki-wizard](../218-ki-wizard/feature.feature) | ki-form.schema | Step and validity transitions (~40) | Native wizard and form context |
| `ki-wizard-step` | [218-ki-wizard](../218-ki-wizard/feature.feature) | ki-form.validation (portable portion) | — | Native form step boundary |

### AI and content

| Component | Reused web spec | Existing pure modules | TSX logic to extract | Native mapping and host capability |
| --- | --- | --- | --- | --- |
| `ki-ai-label` | [089-ki-ai-label](../089-ki-ai-label/feature.feature) | ki-ai-label.provenance | — | Inline disclosure with native popover |
| `ki-checkpoint` | [210-ki-checkpoint](../210-ki-checkpoint/feature.feature) | — | Restore action guard (~10) | Timeline checkpoint and host restore action |
| `ki-citation` | [110-ki-sources](../110-ki-sources/feature.feature) | sources-model | Open/dismiss state (~10) | Inline button and native reference panel |
| `ki-code-block` | [127-ki-code-block](../127-ki-code-block/feature.feature) | ki-code-block.behavior (portable portion) | Copy state (~15) | Horizontal Text scroller and host clipboard callback |
| `ki-context-meter` | [211-ki-context-meter](../211-ki-context-meter/feature.feature) | ki-context-meter.data | — | Native bar with accessible context breakdown |
| `ki-conversation` | [115-ki-conversation](../115-ki-conversation/feature.feature) | — | New-message follow policy (~25) | FlatList with controlled auto-scroll |
| `ki-conversation-list` | [209-ki-conversation-list](../209-ki-conversation-list/feature.feature) | ki-conversation-list.data, keyboard-intent | Active and row action state (~20) | Grouped native list |
| `ki-copy-button` | [086-ki-copy-button](../086-ki-copy-button/feature.feature) | ki-copy-button.behavior (portable portion) | Completion/reset policy (~15) | Host clipboard callback |
| `ki-file-card` | [213-ki-file-card](../213-ki-file-card/feature.feature) | ki-file-card.format, ki-progress.math, url-scheme | — | File metadata with host open/download actions |
| `ki-markdown` | [130-ki-markdown](../130-ki-markdown/feature.feature) | ki-markdown.inline, url-scheme | Block and code routing policy (~15) | Native Text and View tree with safe URL handling |
| `ki-message` | [115-ki-conversation](../115-ki-conversation/feature.feature) + [131-message-actions](../131-message-actions/feature.feature) | ki-message.branches, ki-message.reply-order | Branch, reaction and action dispatch (~30) | Native bubble with actions |
| `ki-plan` | [212-ki-plan](../212-ki-plan/feature.feature) | array-data (portable portion) | Progress and expansion derivation (~25) | Native grouped task list |
| `ki-plan-step` | [212-ki-plan](../212-ki-plan/feature.feature) | — | — | Status row with step action |
| `ki-prompt-input` | [116-ki-prompt-input](../116-ki-prompt-input/feature.feature) | ki-prompt-input.mentions, ki-prompt-input.files (portable portion), keyboard-intent | Send eligibility and attachment state (~50) | Multiline TextInput with host picker and voice callbacks |
| `ki-reasoning` | [118-ki-reasoning](../118-ki-reasoning/feature.feature) | ki-reasoning.duration | — | Expandable reasoning text |
| `ki-source` | [110-ki-sources](../110-ki-sources/feature.feature) | — | — | Host-provided link label and metadata |
| `ki-sources` | [110-ki-sources](../110-ki-sources/feature.feature) | sources-model | Group expansion and handoff (~15) | Native sources list |
| `ki-suggestion` | [117-ki-suggestions](../117-ki-suggestions/feature.feature) | ki-suggestion.title | — | Accessible suggestion action |
| `ki-suggestions` | [117-ki-suggestions](../117-ki-suggestions/feature.feature) | — | Disabled and selection guards (~10) | Suggestion group |
| `ki-tool-call` | [129-ki-tool-call](../129-ki-tool-call/feature.feature) | ki-tool-call.duration | Status and output selection (~15) | Expandable title, status and output |
| `ki-transcript` | [228-ki-transcript](../228-ki-transcript/feature.feature) | ki-transcript.model, url-scheme | Playback/follow intent (~25) | Scrollable transcript with host playback and seek |

### Data and time

| Component | Reused web spec | Existing pure modules | TSX logic to extract | Native mapping and host capability |
| --- | --- | --- | --- | --- |
| `ki-calendar` | [234-ki-calendar](../234-ki-calendar/feature.feature) | ki-calendar.dates, ki-date-picker.dates | View and month/selection transitions (~30) | Native calendar grid |
| `ki-calendar-event` | [234-ki-calendar](../234-ki-calendar/feature.feature) | — | — | Accessible event in native day cell |
| `ki-chart` | [180-ki-chart](../180-ki-chart/feature.feature) | chart-data, chart-model, chart-layout, chart-math, chart-plot, chart-svg and dependencies | Hover-free series selection (~30) | SVG geometry and accessible data alternatives |
| `ki-date-picker` | [124-ki-date-picker](../124-ki-date-picker/feature.feature) | ki-date-picker.dates | Draft/commit and view transitions (~35) | TextInput with modal calendar, no system picker dependency |
| `ki-format-date` | [093-ki-format](../093-ki-format/feature.feature) | format-date, format-locale | — | Localized Text |
| `ki-format-number` | [093-ki-format](../093-ki-format/feature.feature) | format-locale | Format-option dispatch (~15) | Localized Text |
| `ki-meter` | [244-ki-meter](../244-ki-meter/feature.feature) | ki-meter.math, format-exact-number, format-locale | — | Meter and accessible value |
| `ki-pagination` | [100-ki-pagination](../100-ki-pagination/feature.feature) | ki-pagination.model | Destination and change policy (~15) | Accessible page actions |
| `ki-relative-time` | [093-ki-format](../093-ki-format/feature.feature) | ki-relative-time.timing, format-date, format-locale | — | Localized Text with shared refresh policy |
| `ki-sparkline` | [181-ki-sparkline](../181-ki-sparkline/feature.feature) | sparkline-data | — | Compact SVG path with accessible summary |
| `ki-table` | [097-ki-table](../097-ki-table/feature.feature) | ki-table.sort, ki-table.selection | Sort request and selection transitions (~30) | Native row groups with horizontal scroll |
| `ki-time-input` | [108-ki-time-input](../108-ki-time-input/feature.feature) | ki-time-input.time | Edit and slot commit transitions (~30) | Masked TextInput and modal time options |
| `ki-time-slot-picker` | [220-ki-time-slot-picker](../220-ki-time-slot-picker/feature.feature) | ki-time-slot-picker.schedule, keyboard-intent, roving-focus | Focus and selection transitions (~15) | Native selectable slot grid |
| `ki-timeline` | [114-ki-timeline](../114-ki-timeline/feature.feature) | ki-timeline.time | — | Chronological accessible list |
| `ki-timeline-item` | [114-ki-timeline](../114-ki-timeline/feature.feature) | ki-timeline.time | — | Accessible event row |

### Later lots

- **Native GenUI.** Validate with the neutral catalog, fail closed for unmapped tags and unknown glyph names, and reuse URL policy and action throttling. Generalize the existing action budget identity from DOM Element to opaque object in its own behavior-preserving change. Bundle the audited validation boundary and its schema implementation. Report any peer or size conflict before exposing the renderer.
- **Gallery and docs.** Document per-entry imports, Expo Go and bare integration, four composition demos, density, modes, RTL and 200% text. Capture iOS and Android evidence for all gallery states.
