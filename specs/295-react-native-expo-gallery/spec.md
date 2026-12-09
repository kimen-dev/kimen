# Feature Specification: React Native Expo gallery

## Scope

Use Expo Go on a physical iOS or Android device to exercise the workspace's native components. The gallery lives under `tools/`, the workspace location for private tooling. It builds its index and routes from the native manifest and discovers themes and groups from the native package's exported registry entries. New landed tags require a usable example before generation succeeds. The native package owns component behavior, rendering and tokens.

The review has a component index, a page of example states for every component and a device checklist for each page. The checklist combines the component's applicable matrix outcomes with the baseline checks for the current platform. Completion belongs to the current session on that device. The layout preview supplements the actual 200 percent accessibility setting, which is the device acceptance check. Appearance displays the current native layout direction. A fixture with an authored direction asks for that launch when the current direction differs. Expo Go reads the layout direction from the project manifest on launch. Reviewers start the project with an explicit direction for both iOS and Android verification. Automatic direction depends on the Expo Go host's locale support.

The state sweep opens available disclosures and reads the rendered native tree in every theme, scheme and density. It opens nested conversation editors, confirmation sheets and mounted programmatic overlays. The fixture audit checks native props and direct member order at compound component boundaries. The rendered audit checks accessible names, 3:1 contrast for glyphs and 4.5:1 for text on enabled controls, edits after blur, visible authored text and fixture values in native semantics and graphics. The focus indicator must reach 3:1 against an adjacent surface and clear on blur. The target audit intersects the hit region with positioned clipping ancestors and requires at least 44 dp on both axes. Disabled controls retain accessible names and a rendered presence. Spec 043 exempts their paint from the contrast floor. Failures identify the page, state and affected element.

Each scenario-specific device check declares its example state, interaction steps, observable outcome and a mutation that must cause its exercise to fail. Build generation opens the checklist links in Jest and runs the exercises. An absent state, an inapplicable scenario, an unsuccessful exercise or a surviving mutation stops generation. Physical observations cover screen-reader speech, system focus and touch where native layout or the operating system determines the result.

## Derived from

- [React Native foundation](../277-react-native-foundation/spec.md#native-applicability) and the component applicability matrices named in the native manifest.
- [ki-icon S12](../069-ki-icon/feature.feature) for theme and scheme review of gallery appearances. The native gallery covers the pilot views through S1 below.
- The native views and token groups. Navigation, fields and action controls derive from ki-button and ki-input. Page and example surfaces derive from ki-card and the semantic surface and ink tokens.
- Each tag's existing `gallery.ts` examples. The build projects portable examples onto native props and slots and adapts browser-only triggers and richer data to the native contract.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S4, S5, S6 | |
| Keyboard path | | The checklist exercises device focus and activation. React Native supplies the gallery controls' platform keyboard path. |
| Assistive-tech outcome | S4 | |
| Form participation | | Searches and checklist progress are local interactions. They do not submit a form. |
| Theming | S1, S3 | |

## Gherkin

```gherkin
Feature: Review native component examples on a phone
  The reviewer can find each native view, vary its presentation and record device observations.

  # S1
  Scenario: Open a page for every native component in every appearance
    Given the native component inventory and the available themes
    When the reviewer opens a component page in a theme and scheme
    Then the page displays the component's example states

  # S2
  Scenario: Search for a component by name
    Given the component index shows the complete native inventory
    When the reviewer searches for "icon button"
    Then the index shows ki-icon-button among the matching components
    And unrelated components are hidden

  # S3
  Scenario: Change the presentation used by the examples
    Given a component page is open
    When the reviewer changes an appearance control
    Then the gallery shows the selected setting and uses it for the examples

  # S4
  Scenario: Inspect device verification outcomes
    Given the reviewer is inspecting the ki-button example states
    When the reviewer opens its device checklist
    Then the checklist exposes screen-reader, hardware keyboard and 200 percent text checks
    And checkboxes expose their completion state to assistive technology

  # S5
  Scenario: Record an observation for one component
    Given the device checklist for ki-button has a pending check
    When the reviewer marks the check done
    Then that check remains done when revisiting ki-button during the session
    And other components keep their own completion state

  # S6
  Scenario: Each example state says what it shows
    Given a component page with several example states
    When the reviewer moves to a later state
    Then the page names what sets that state apart, such as its variant and tone
    And the search keyboard and caret follow the selected scheme
    And the search value stays centred in its field
```

## Native applicability

The existing native matrices remain the source of component outcomes. Each gallery page draws checklist items from every matrix registered for its tag. The gallery tests cover the example and checklist surfaces. Physical observations are recorded separately on the phone.
