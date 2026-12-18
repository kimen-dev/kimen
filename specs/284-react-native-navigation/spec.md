# 284 · React Native navigation primitives

## Behavior

Native stacks, grids, page headers, button groups, disclosures, tabs and steppers retain the web contracts below.

## Gherkin

```gherkin
Feature: Native navigation and structure primitives
  Authors arrange content and expose navigation and progress through native views.

  # S1
  Scenario: Focusing a native tab keeps the current panel open
    Given a native tab list with Email selected and Notifications available
    When keyboard focus reaches Notifications
    Then Email remains selected and its panel remains visible

  # S2
  Scenario: A stepper exposes its current position as a native value
    Given a native stepper with Invite current in a sequence of three steps
    When assistive technology queries Setup progress
    Then it can read step 2 of 3 as the current progress value
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S2 | The native progress value supplements the core behavior in the web matrices. |
| Keyboard path | S1 | The adapted web scenarios cover activation and platform traversal. |
| Assistive-tech outcome | S2 | The web matrices cover the reused roles and states. |
| Form participation | | These primitives have no form value or validation. |
| Theming | | The web matrices cover theming through native token composition. |

## Derived from

- [074-ki-stack-grid](../074-ki-stack-grid/feature.feature)
- [191-ki-page-header](../191-ki-page-header/feature.feature)
- [083-ki-button-group](../083-ki-button-group/feature.feature)
- [085-ki-details](../085-ki-details/feature.feature)
- [014-ki-tabs](../014-ki-tabs/feature.feature)
- [113-tabs-variants](../113-tabs-variants/feature.feature)
- [092-ki-stepper](../092-ki-stepper/feature.feature)

## Native applicability

Pointer-dependent rows require [native host pointer delivery](../../packages/react-native/README.md#pointer-hover). Stock builds use the available touch and focus paths.

### ki-stack

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Axis, child semantics and default spacing carry over. |
| S2 | Adapted | Native flex wraps and distributes space using the child’s flex style. |
| S3 | Not applicable | These are grid track rules. |
| S4 | Not applicable | These are grid track rules. |
| S5 | Adapted | Native traversal follows authored order and platform focus. |
| S6 | Applies | Axis, child semantics and default spacing carry over. |
| S7 | Adapted | Native theme overrides resolve the selected spacing step. |
| S8 | Not applicable | A2UI native rendering belongs to the GenUI lot. |
| S9 | Applies | Axis, child semantics and default spacing carry over. |

### ki-grid

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Not applicable | These are stack flex rules. |
| S2 | Not applicable | These are stack flex rules. |
| S3 | Adapted | Measured width drives flex tracks. Direct children opt into a span with the native data-span marker. |
| S4 | Adapted | Measured width drives flex tracks. Direct children opt into a span with the native data-span marker. |
| S5 | Adapted | Native traversal follows authored order and platform focus. |
| S6 | Applies | Child semantics and default spacing carry over. |
| S7 | Adapted | Native theme overrides resolve the selected spacing step. |
| S8 | Not applicable | A2UI native rendering belongs to the GenUI lot. |
| S9 | Applies | Child semantics and default spacing carry over. |

### ki-page-header

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Actions follow the heading on a narrow surface. |
| S2 | Adapted | Platform focus visits location and actions in reading order. |
| S3 | Adapted | Native header semantics expose the title. The authored location retains its own semantics; native has no numbered heading level. |
| S4 | Adapted | Override the native title ink through the theme. |
| S5 | Applies | The supporting description uses the active theme body weight. |

### ki-button-group

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Spacing and the explicit size apply to pilot buttons. |
| S2 | Adapted | Inherit the first variant and size. Join the painted edges with square inner corners and retain individual touch targets and rounded outer corners. |
| S3 | Applies | Spacing and the explicit size apply to pilot buttons. |
| S4 | Adapted | The joined anchor opens the native menu without activating Save. On iOS the anchor exposes its expanded state. Android offers a labeled TalkBack action for opening or closing the menu that clears when the anchor is unavailable. The open panel exposes its menu role. The web trigger announces an explicit menu popup through `aria-haspopup="menu"`. |
| S5 | Adapted | Enabled actions stay individually operable in reading order in both modes. Tab, D-pad and Full Keyboard Access own traversal. |
| S6 | Adapted | Enabled actions stay individually operable in reading order in both modes. Tab, D-pad and Full Keyboard Access own traversal. |
| S7 | Adapted | Enabled actions stay individually operable in reading order in both modes. Tab, D-pad and Full Keyboard Access own traversal. |
| S8 | Adapted | Enabled actions stay individually operable in reading order in both modes. Tab, D-pad and Full Keyboard Access own traversal. |
| S9 | Adapted | Name the group or toolbar on a separate screen-reader element. Android omits its unsupported group role. Children keep their own focus stops. |
| S10 | Adapted | Android focus shows the tooltip and preserves the toggle’s accessible name and checked state. On iOS, use a touch hold. iPhone Fabric emits View focus events only when its internal `enableImperativeFocus` flag is enabled. |
| S11 | Adapted | Use native frame and separator tokens; authored children keep their own semantics. |

[React Native’s iPhone Fabric focus events](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1877-L1903) · [Default flag value](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h#L160-L162)

### ki-details

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Activation reports the resulting state and disabled activation does not toggle. |
| S2 | Adapted | A change to the host prop reapplies the state without echoing the callback. |
| S3 | Adapted | Host writes preserve the disclosure state while disabled. Android switches the summary to a passive host with disabled semantics and no expanded tag or actions. |
| S4 | Not applicable | The accordion composition owns these scenarios. |
| S5 | Not applicable | The accordion composition owns these scenarios. |
| S6 | Not applicable | Script-free HTML and browser find-in-page are browser facilities. |
| S16 | Adapted | Name exclusivity is scoped to the nearest native theme provider for standalone peers. |
| S7 | Adapted | The platform activates and traverses enabled summary buttons. |
| S8 | Adapted | The platform activates and traverses enabled summary buttons. |
| S9 | Adapted | A rich summary stays visible and supplies the button name. The decorative chevron is hidden from assistive technology. |
| S10 | Not applicable | Script-free HTML and browser find-in-page are browser facilities. |
| S11 | Adapted | The surface supports a native linear gradient and the summary uses its themed hover colors when the host enables pointer delivery. Core View filters operate on the view and its descendants. They cannot filter content behind the surface. |
| S12 | Adapted | The chevron is at inline end through native direction. |
| S13 | Adapted | Disclosure updates are immediate, including under reduced motion. |
| S14 | Applies | Increased contrast keeps the disclosure boundary and keyboard focus indicator visible. |
| S15 | Adapted | The summary is at least 44 dp tall. |
| S17 | Adapted | Two native activations return to the initial disclosure state. |
| S18 | Not applicable | The accordion composition owns these scenarios. |
| S19 | Adapted | The native theme controls body inset. |
| S20 | Adapted | Text and rich headers share the same flexible minimum; larger content can grow. |
| S21 | Not applicable | The accordion composition owns these scenarios. |
| S22 | Adapted | The native frame reads the theme card fill and corner with a native touch floor. |
| S23 | Not applicable | The inset or outer browser ring is web-specific. The native summary owns a platform focus indicator. |

### ki-accordion

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S2 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S3 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S4 | Applies | Exclusive and independent member behavior carry over. |
| S5 | Applies | Exclusive and independent member behavior carry over. |
| S6 | Not applicable | Browser fallback and search are browser facilities. |
| S16 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S7 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S8 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S9 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S10 | Not applicable | Browser fallback and search are browser facilities. |
| S11 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S12 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S13 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S14 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S15 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S17 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S18 | Adapted | Two native activations return a member to the initial state. |
| S19 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S20 | Not applicable | These contracts apply at the disclosure entry; the accordion supplies grouping and framing. |
| S21 | Adapted | Members share one token-backed frame and body spacing with flexible summary height. |
| S22 | Not applicable | Each child disclosure owns its standalone frame and focus behavior. |
| S23 | Not applicable | Each child disclosure owns its standalone frame and focus behavior. |

### ki-tabs

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Selection, disabled handling, fallback and callbacks carry over. |
| S2 | Applies | Selection, disabled handling, fallback and callbacks carry over. |
| S3 | Applies | Selection, disabled handling, fallback and callbacks carry over. |
| S12 | Applies | Selection, disabled handling, fallback and callbacks carry over. |
| S18 | Applies | Selection, disabled handling, fallback and callbacks carry over. |
| S20 | Not applicable | JSX uses booleans and has no HTML attributes. |
| S4 | Adapted | Android maps horizontal focus to the enabled destination. Activation selects the tab and changes the panel. |
| S13 | Adapted | Android horizontal focus wraps around the strip and skips disabled tabs. Activation selects. |
| S5 | Adapted | Platform traversal visits enabled tabs in reading order; activation alone selects. |
| S14 | Adapted | Platform traversal visits enabled tabs in reading order; activation alone selects. |
| S6 | Adapted | Android forward focus from the selected tab targets a paired passive panel. Other transitions follow platform traversal, and activation alone selects. |
| S15 | Not applicable | Panel semantics and focus are covered at the panel entry. |
| S16 | Adapted | Android horizontal focus mirrors the reading direction. Activation selects. |
| S7 | Adapted | The native tab list and tabs expose a name, role and selected state. |
| S8 | Not applicable | Panel semantics and focus are covered at the panel entry. |
| S9 | Adapted | The native token provider selects brand and scheme. |
| S10 | Adapted | The native token provider selects brand and scheme. |
| S11 | Adapted | Native direction mirrors the strip without reordering authored tabs. |
| S17 | Adapted | Panel switches are immediate, including under reduced motion. |
| S21 | Adapted | Two activations still select the tab only once. |
| S22 | Not applicable | The individual tabs own browser pointer hover. |

### ki-tab

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Not applicable | These are tab list, pairing and panel contracts. |
| S2 | Adapted | Disabled tabs cannot activate. Platform traversal and activation replace automatic arrow-key selection. |
| S3 | Not applicable | These are tab list, pairing and panel contracts. |
| S12 | Not applicable | These are tab list, pairing and panel contracts. |
| S18 | Not applicable | These are tab list, pairing and panel contracts. |
| S20 | Not applicable | JSX uses booleans and has no HTML attributes. |
| S4 | Adapted | Android maps horizontal focus to the enabled destination. Activation selects the tab and changes the panel. |
| S13 | Adapted | Android horizontal focus wraps around the strip and skips disabled tabs. Activation selects. |
| S5 | Adapted | Disabled tabs cannot activate. Platform traversal and activation replace automatic arrow-key selection. |
| S14 | Adapted | Disabled tabs cannot activate. Platform traversal and activation replace automatic arrow-key selection. |
| S6 | Not applicable | These are tab list, pairing and panel contracts. |
| S15 | Not applicable | These are panel contracts. |
| S16 | Adapted | Android horizontal focus mirrors the reading direction. Activation selects. |
| S7 | Adapted | Each native tab exposes its name and selected state. |
| S8 | Not applicable | These are panel contracts. |
| S9 | Not applicable | These are tab list, pairing and panel contracts. |
| S10 | Not applicable | These are tab list, pairing and panel contracts. |
| S11 | Not applicable | These are tab list, pairing and panel contracts. |
| S17 | Not applicable | These are tab list, pairing and panel contracts. |
| S21 | Adapted | Two native activations keep the selection and only its first change reports. |
| S22 | Not applicable | The native tab exposes touch press and platform focus states. |

### ki-tab-panel

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | The selected tab reveals its paired panel. |
| S2 | Not applicable | These are tab list and tab contracts. |
| S3 | Not applicable | These are tab list and tab contracts. |
| S12 | Not applicable | These are tab list and tab contracts. |
| S18 | Not applicable | These are tab list and tab contracts. |
| S20 | Not applicable | JSX uses booleans and has no HTML attributes. |
| S4 | Not applicable | These are tab list and tab contracts. |
| S13 | Not applicable | These are tab list and tab contracts. |
| S5 | Not applicable | These are tab list and tab contracts. |
| S14 | Not applicable | These are tab list and tab contracts. |
| S6 | Not applicable | These are tab list and tab contracts. |
| S15 | Adapted | Android uses nextFocusForward from the selected tab to its named passive panel target. iOS presents the name as a VoiceOver heading. Its explicit focusable flag only applies to tvOS, and a passive heading lacks an interactive trait. Panels with controls retain separate traversal. [Android forward focus](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/ReactAndroid/src/main/java/com/facebook/react/views/view/ReactViewManager.kt#L234) [iOS focusable flag](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L545) [iOS focus eligibility](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1435) |
| S16 | Not applicable | These are tab list and tab contracts. |
| S7 | Not applicable | These are tab list and tab contracts. |
| S8 | Applies | The active panel exposes its tab name and leaves its interactive descendants reachable. |
| S9 | Not applicable | These are tab list and tab contracts. |
| S10 | Not applicable | These are tab list and tab contracts. |
| S11 | Not applicable | These are tab list and tab contracts. |
| S17 | Not applicable | These are tab list and tab contracts. |
| S21 | Not applicable | These are tab list and tab contracts. |
| S22 | Not applicable | The parent strip owns browser pointer hover. |

### ki-tab variants

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Icon arrangement, accessible label and label requirement carry over. |
| S2 | Adapted | Platform traversal reaches enabled tabs in order. Activation alone selects. |
| S3 | Applies | Icon arrangement, accessible label and label requirement carry over. |
| S4 | Adapted | Icon tabs still require visible content. Plain text names the tab and panel, or an authored accessibilityLabel names both when a component renders the visible label. |
| S5 | Applies | Both native variants retain a distinct selection marker and label ink in increased contrast. |
| S6 | Adapted | Token-backed primary indicator spans content; secondary spans the target. |
| S7 | Adapted | Native direction mirrors the inline icon placement. |
| S8 | Applies | Inline icon tabs follow the strip height and stacked icon tabs keep their own taller height, with the label still shown. |

### ki-tab-panel variants

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Not applicable | These are tab item presentation and traversal contracts. |
| S2 | Not applicable | These are tab item presentation and traversal contracts. |
| S3 | Applies | Decorative icons do not name a panel; an unlabelled icon tab does not reveal one. |
| S4 | Applies | Decorative icons do not name a panel; an unlabelled icon tab does not reveal one. |
| S5 | Not applicable | These are tab item presentation and traversal contracts. |
| S6 | Not applicable | These are tab item presentation and traversal contracts. |
| S7 | Not applicable | These are tab item presentation and traversal contracts. |
| S8 | Not applicable | These are tab item presentation and traversal contracts. |

### ki-stepper

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Ordered progress, narrow disclosure, position updates and localisation carry over. |
| S2 | Applies | Ordered progress, narrow disclosure, position updates and localisation carry over. |
| S3 | Applies | Ordered progress, narrow disclosure, position updates and localisation carry over. |
| S4 | Adapted | Platform traversal and activation reach enabled links and the compact disclosure. |
| S5 | Adapted | Platform traversal and activation reach enabled links and the compact disclosure. |
| S6 | Adapted | Passive steps expose their state to the screen reader without an input focus stop. Android uses a named element for its unsupported list-item role. Progress uses accessibilityValue. |
| S7 | Adapted | Native component tokens set the marker fill. |
| S8 | Adapted | Native horizontal direction follows reading order. |
| S9 | Not applicable | These are step link contracts covered at the step entry. |
| S10 | Applies | Increased contrast preserves the status glyphs and separate current and upcoming marker outlines. |
| S11 | Adapted | Progress updates are immediate, including under reduced motion. |
| S12 | Applies | Ordered progress, narrow disclosure, position updates and localisation carry over. |
| S13 | Not applicable | These are step link contracts covered at the step entry. |
| S14 | Not applicable | These are step link contracts covered at the step entry. |
| S15 | Not applicable | These are step link contracts covered at the step entry. |
| S16 | Not applicable | These are step link contracts covered at the step entry. |
| S17 | Not applicable | HTML before component registration is browser-specific. |
| S18 | Not applicable | Native summary focus follows the platform indicator and the 44 dp touch minimum. |

### ki-step

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | The step label and description remain visible. |
| S2 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S3 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S4 | Adapted | Only a completed step with href creates a native link with a 44 dp minimum target. |
| S5 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S6 | Adapted | Passive steps expose their state through a separate screen-reader element. Android uses its name and state for the unsupported list-item role. An authored link keeps its name and inherits the current step state. |
| S7 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S8 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S9 | Adapted | Only a completed step with href creates a native link with a 44 dp minimum target. |
| S10 | Applies | The step paints the corresponding status glyph or outline with the increased-contrast palette. |
| S11 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S12 | Not applicable | These are responsive layout and progress contracts at the stepper entry. |
| S13 | Adapted | An authored native link owns navigation and stays a single platform focus stop. |
| S14 | Adapted | An authored native link owns navigation and stays a single platform focus stop. |
| S15 | Adapted | Passive steps expose their state through a separate screen-reader element. Android uses its name and state for the unsupported list-item role. An authored link keeps its name and inherits the current step state. |
| S16 | Adapted | Generated links use themed ink; a native authored link owns its styling. |
| S17 | Not applicable | HTML before component registration is browser-specific. |
| S18 | Not applicable | The owning stepper draws the web compact disclosure. |
