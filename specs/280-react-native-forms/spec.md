# React Native form controls

## Behavior contract

```gherkin
Feature: Native form controls participate in mobile accessibility
  People can reach each choice, activate controls and edit values using native input and accessibility.

  # S1
  Scenario: Accessibility tap activates a checkbox once
    Given a native checkbox labeled "Europe" is unchecked
    When VoiceOver activates Europe
    Then Europe reports one change to checked

  # S2
  Scenario: Moving focus leaves the selected radio unchanged
    Given the native Regions group has Europe selected and Americas unselected
    When the platform moves hardware focus to Americas
    Then Europe stays selected
    And Americas remains available for activation

  # S3
  Scenario: Large text keeps a multiline entry available
    Given a native textarea displays "Shipping instructions"
    When the device uses 200 percent text scaling
    Then the label and editor scale with the device
    And the editor retains room for the declared rows

  # S4
  Scenario: Native accessibility adjustment changes a quantity
    Given the native Seats field displays 3 with a maximum of 4
    When assistive technology invokes its increment action
    Then Seats reports a quantity of 4

  # S5
  Scenario: Copy a native choice label independently of activation
    Given a native choice with a visible label and a separate Copy action
    When a person activates Copy
    Then the application receives the label without changing the choice
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S5 | Native activation and native adjustable actions. |
| Keyboard path | S2 | The device focus engine owns traversal. |
| Assistive-tech outcome | S1, S3, S4 | Platform activation, scaled text and adjustable actions. |
| Form participation | | HTML form APIs are excluded. The app owns the committed value. |
| Theming | | Theme behavior is reused from the web scenarios below. |

## Derived from

[006-ki-checkbox](../006-ki-checkbox/feature.feature), [077-ki-checkbox-group](../077-ki-checkbox-group/feature.feature), [007-ki-radio-group](../007-ki-radio-group/feature.feature), [008-ki-switch](../008-ki-switch/feature.feature), [003-ki-input](../003-ki-input/feature.feature), [004-ki-textarea](../004-ki-textarea/feature.feature), [091-ki-number-input](../091-ki-number-input/feature.feature).

## Native applicability

### ki-checkbox

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Activation changes the checked state and reports onChange without a separate input event. |
| S2 | Applies | A disabled checkbox does not change. |
| S3 | Applies | Selecting an unchecked partially selected checkbox resolves it to checked. |
| S19 | Applies | Selecting a checked partially selected checkbox resolves it to unchecked. |
| S20 | Applies | Activating the label toggles the checkbox. |
| S23 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S24 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S27 | Applies | An empty checkbox label leaves no extra inline space. |
| S5 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S6 | Adapted | Native hardware or assistive activation reaches the same guarded press path. |
| S7 | Applies | The checkbox exposes its name, role and state. |
| S8 | Applies | A partial selection is exposed as mixed. |
| S9 | Applies | The disabled state is exposed to assistive technology. |
| S10 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S11 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S12 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S13 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S14 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S15 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S16 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S17 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S18 | Adapted | Logical row direction is set by the provider. |
| S21 | Adapted | Reduced motion disables press feedback animation. |
| S25 | Not applicable | Native labels use platform touch and focus conventions. |
| S26 | Applies | An authored Copy action copies the visible label separately from activation. |
| S28 | Adapted | The row can grow with scaled label text. |
| S29 | Adapted | Press and accessibility activation report a proposal while preserving mixed state. The host writes checked and indeterminate. An explicit group value owns the checked state when present. |
| S30 | Not applicable | HTML form reset and FormData are web APIs. The host can restore native props. |

### ki-checkbox-group

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Toggling a second option preserves the first selection. |
| S2 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S3 | Adapted | Native hardware or assistive activation reaches the same guarded press path. |
| S4 | Applies | Assistive technology can identify the group and the options. |
| S5 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S6 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S7 | Adapted | After user interaction, a range overflow uses the authored error message and exposes it as the group hint. |
| S8 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S9 | Adapted | Disabled options stay selected and leave the hardware focus path. |
| S10 | Adapted | Native logical horizontal layout uses the themed gap. |
| S11 | Adapted | Supplying a new selection silently updates matching options. An explicit empty selection clears checked children. With value omitted, a controlled child uses its checked prop even after the group cached an earlier selection. |
| S12 | Not applicable | Native catalog and protocol rendering belong to a later lot. |
| S13 | Applies | A hidden legend still names the group, and is announced once. |
| S14 | Not applicable | Browser IDREF naming is replaced by the authored native group label. |
| S15 | Not applicable | Browser IDREF naming is replaced by the authored native group label. |
| S16 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |

### ki-radio

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S2 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S3 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S4 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S19 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S27 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S31 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S34 | Applies | An empty radio option label leaves no extra inline space. |
| S5 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S6 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S7 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S8 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S9 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S20 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S21 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S25 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S10 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S11 | Applies | A disabled option is exposed as unavailable. |
| S22 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S23 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S28 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S29 | Not applicable | Browser IDREF naming is replaced by the authored native group label. |
| S30 | Not applicable | Browser IDREF naming is replaced by the authored native group label. |
| S12 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S13 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S14 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S15 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S24 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S16 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S17 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S18 | Not applicable | The radio-group matrix owns this group-level behavior. |
| S32 | Not applicable | Native labels use platform touch and focus conventions. |
| S33 | Applies | An authored Copy action copies the visible label separately from activation. |
| S35 | Adapted | The option row can grow with scaled label text. |

### ki-radio-group

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Selecting an option makes it the group's single choice. |
| S2 | Applies | Selecting another option releases the previous one. |
| S3 | Applies | A disabled option cannot be selected. |
| S4 | Applies | A value matching no option leaves the group unselected. |
| S19 | Applies | A disabled group cannot change selection. |
| S27 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S31 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S34 | Not applicable | Native labels use platform touch and focus conventions. |
| S5 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S6 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S7 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S8 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S9 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S20 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S21 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S25 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S10 | Applies | The group exposes its name, role and the selected state. |
| S11 | Applies | A disabled option is exposed as unavailable. |
| S22 | Adapted | The group name includes the localized required instruction. |
| S23 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S28 | Applies | A hidden label still names the group, and is announced once. |
| S29 | Not applicable | Browser IDREF naming is replaced by the authored native group label. |
| S30 | Not applicable | Browser IDREF naming is replaced by the authored native group label. |
| S12 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S13 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S14 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S15 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S24 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S16 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S17 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S18 | Adapted | Native options retain authored order in the provider direction. |
| S32 | Not applicable | Native labels use platform touch and focus conventions. |
| S33 | Applies | An option can expose a separate Copy action without changing group selection. |
| S35 | Not applicable | Native labels use platform touch and focus conventions. |

### ki-switch

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | Activation turns the switch on and reports onChange without a separate input event. |
| S2 | Applies | Toggling the switch again turns it off. |
| S3 | Applies | A disabled switch does not toggle. |
| S4 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S17 | Applies | Activating the slotted label toggles the switch. |
| S25 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S27 | Not applicable | React props replace browser attribute coercion and DOM click APIs. |
| S5 | Adapted | The platform traverses every enabled option in authored reading order. Focus preserves selection, and activation selects. Verify Android Tab and D-pad and iOS Full Keyboard Access on device. |
| S6 | Adapted | Native hardware or assistive activation reaches the same guarded press path. |
| S20 | Adapted | The disabled switch is unavailable and skipped for keyboard activation. |
| S7 | Applies | The switch exposes its name, role and state. |
| S8 | Applies | Assistive technology observes the state change. |
| S9 | Applies | The disabled state is exposed to assistive technology. |
| S10 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S11 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S12 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S13 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S18 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S21 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S14 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S15 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S16 | Adapted | The thumb and label follow native logical direction. |
| S19 | Adapted | Reduced motion suppresses custom press animation. |
| S23 | Adapted | Themed glyph ink follows the checked and disabled state. |
| S24 | Adapted | Transparent glyph ink hides the state mark. |
| S26 | Adapted | The rendered thumb uses its generated shadow token. |
| S28 | Applies | A settings row fills its field and rows of supporting text appear beneath it. |
| S29 | Applies | A trailing value leaves the switch name intact. |
| S30 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S31 | Not applicable | Native labels use platform touch and focus conventions. |
| S32 | Applies | An authored Copy action copies the visible label separately from activation. |
| S33 | Adapted | A nameless visual label adds no space beyond the touch target. |
| S34 | Applies | Label spacing follows changes to the switch label slot. |
| S35 | Adapted | The row can grow with scaled label text. |

### ki-input

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Typing fills the field and the page observes it. |
| S2 | Applies | Committing an edit reports a change. |
| S3 | Applies | A disabled input accepts no entry. |
| S4 | Applies | A readonly input shows its value but rejects edits. |
| S5 | Applies | A password field obscures what is typed. |
| S6 | Applies | Unknown type values fall back to plain text. |
| S19 | Applies | The label is rendered on screen. |
| S20 | Applies | Assigning the value programmatically replaces the displayed value. |
| S21 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S7 | Adapted | Native hardware focus reaches the editor and enables its focus treatment. |
| S8 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S22 | Adapted | Android presents the selectable value as native text eligible for Tab and D-pad focus. Kimen draws no focus ring. iOS disables the underlying noneditable UITextField, which has no editing focus stop or Kimen ring. Verify system focus reachability and highlights on device. |
| S9 | Applies | The field is exposed as a labeled text entry. |
| S10 | Adapted | The editor name includes the localized required instruction. |
| S11 | Applies | The disabled state is exposed to assistive technology. |
| S23 | Applies | The placeholder never becomes the accessible name. |
| S24 | Adapted | Android presents a labeled text value. iOS presents a noneditable text field. |
| S25 | Adapted | Supported autocomplete strings bind to native autofill hints. |
| S12 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S13 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S14 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S15 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S26 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S27 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S28 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S16 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S17 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S18 | Adapted | Adornments follow logical native row direction. |
| S29 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S30 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S31 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S32 | Adapted | An authored error uses the field danger tokens. |
| S33 | Applies | Hiding the label leaves the field and its supporting text visible. |
| S34 | Applies | A hidden label still names the search field. |

### ki-textarea

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Typing fills the textarea and the page observes the input. |
| S2 | Applies | Line breaks are part of the value. |
| S3 | Adapted | Rows establish the minimum editable height in native typography. |
| S4 | Applies | A readonly textarea preserves its text. |
| S5 | Applies | A disabled textarea accepts no input. |
| S6 | Adapted | Invalid row counts fall back to the generated default. |
| S19 | Applies | The placeholder shows only while the field is empty. |
| S20 | Applies | Committing an edit reports a change. |
| S7 | Adapted | Native hardware focus reaches the editor and enables its focus treatment. |
| S8 | Adapted | Multiline native editing inserts a newline. |
| S21 | Adapted | Platform focus traversal leaves the editor. |
| S9 | Applies | The textarea is exposed as a named multiline text field. |
| S10 | Adapted | The editor name includes the localized required instruction. |
| S11 | Applies | The disabled state is exposed to assistive technology. |
| S22 | Adapted | Android presents the labeled value as selectable native text eligible for Tab and D-pad focus. Kimen draws no focus ring. iOS presents a noneditable UITextView. Full Keyboard Access determines reachability and the system highlight. Selection focus draws no Kimen ring. |
| S25 | Adapted | Supported autocomplete strings bind to native autofill hints. |
| S12 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S13 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S14 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S15 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S16 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S23 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S17 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S18 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S24 | Adapted | The label and editor follow logical native direction. |
| S26 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S27 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S28 | Adapted | An authored error uses the field danger tokens. |

### ki-textarea length modes

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The native field appearance is already mapped under the textarea contract. |
| S2 | Applies | An enabled count shows the displayed length and maximum. |
| S3 | Not applicable | This scenario covers the single-line input. |
| S4 | Adapted | The platform exposes the help hint and announces limit transitions. |
| S6 | Not applicable | The application owns native form validation and submission. |
| S7 | Not applicable | Native theme and focus treatment are mapped under the textarea contract. |
| S5 | Adapted | Soft is the default on web and native. It retains edits. The error uses nonblank errorText, then nonblank maxlengthErrorText, then the shared default. The host owns submission. |
| S8 | Adapted | On native, set `maxlengthMode="hard"` to cap typing and pasting. Kimen receives the full edit from TextInput before fitting it. The help hint remains available. |
| S9 | Adapted | The shared UTF-16 count applies after newline normalization. The editor fits replacement text around the selection. Verify clipboard paste and caret placement on iOS and Android. |
| S10 | Adapted | The editor normalizes CRLF and CR to LF before counting the draft or fitting an edit. It displays the host draft and exposes the length error. While the draft exceeds the hard limit, corrective edits can remove text and replacement text fits within the remaining UTF-16 capacity. Kimen applies the hard limit to normalized input. |

### ki-number-input

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Optional steppers adjust a quantity up to its limit. |
| S2 | Applies | A number can display a unit without showing steppers. |
| S3 | Adapted | The platform traverses the editor and its enabled step controls. Activation or native adjustable actions change the value. Arrow, Home and End handling stays with the platform. |
| S4 | Adapted | Expose the editor value, range, hint and named buttons through native accessibility. |
| S5 | Adapted | A range adjustment updates the value and announces the configured boundary message. |
| S6 | Adapted | The committed callback carries the plain numeric value and the editor shows the localized percentage. |
| S7 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S8 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S9 | Not applicable | HTML form submission, reset and fieldset inheritance are outside these native primitives. The host owns validation and committed values. |
| S10 | Adapted | The generated native theme supplies the rendered tokens. The provider accepts scheme, density and token overrides. |
| S11 | Adapted | Logical native row order follows the provider direction. |
| S12 | Adapted | Stepper targets are at least 44 dp. |
| S13 | Adapted | Increased contrast and focus tokens distinguish the editor boundary. |
| S14 | Adapted | The editor and steppers stay still under reduced motion. |
| S15 | Applies | Invalid text remains available for correction. |

## Constitution impact

Article XII covers these native controls. The platform traverses enabled options in reading order. The host owns committed values and supplied validation messages.
