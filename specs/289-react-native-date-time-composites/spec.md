# Native date and time composites

## Derived from

The two editors derive from the native input field and use the shared field messages.
The calendar and suggested time list use the raised surface and modal dismissal pattern
of the native select. The date grid derives from Calendar. Appointment choices derive
from the select option and segment, with the time-slot picker gap and selection tokens.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4 | The web matrices trace date, time and appointment commitments. |
| Keyboard path | S1 | Platform traversal is verified on device. |
| Assistive-tech outcome | S2, S3, S4 | |
| Form participation | | The web matrices trace canonical submission, validation and reset through KiForm. |
| Theming | | The web matrices trace the reused token scenarios. |

## Gherkin

```gherkin
Feature: Native date and time composites
  People enter dates and times, or activate a choice using their device's accessibility controls.

  # S1
  Scenario: Android Back discards an unconfirmed date
    Given a date picker with a saved date and an unconfirmed choice in its calendar
    When Android Back dismisses the calendar
    Then the saved date remains and no change is reported

  # S2
  Scenario: Accessibility Escape preserves an unfinished time edit
    Given a time field with an unfinished edit and its suggestions open
    When the person dismisses the suggestions with Accessibility Escape
    Then the editor still shows the unfinished edit
    And no change is reported

  # S3
  Scenario: Accessibility activation reports an appointment once
    Given a grid offering an available appointment on 1 December 2026
    When the person activates the appointment using assistive technology
    Then the app receives one choice with the appointment's original ISO start

  # S4
  Scenario: Exact subdivision validation preserves the locale's week start
    Given the app enables exact subdivision validation on a device without locale week data
    And the Departure field uses an English locale with an invalid subdivision override
    When the person opens the calendar
    Then the first weekday heading has the accessible name "Sunday"
```

## Native applicability

### ki-date-picker

[Web contract](../124-ki-date-picker/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Selecting a single day closes the calendar and reports its ISO date. |
| S2 | Applies | The range stays provisional until a second endpoint is chosen. |
| S3 | Applies | Apply saves a complete staged range. |
| S4 | Applies | Cancel discards the draft with no change. |
| S5 | Applies | Native text entry parses the supplied locale. |
| S6 | Adapted | The platform traverses individually exposed days without web grid shortcuts. |
| S7 | Adapted | Out-of-bounds dates are discoverable as disabled and stay out of hardware traversal. |
| S8 | Adapted | Platform activation commits the focused day. |
| S9 | Adapted | Android Back or Escape, or iOS Cancel, scrim or Accessibility Escape, closes the modal and restores screen-reader focus. Hardware focus restoration belongs to the platform. |
| S10 | Adapted | An expanded trigger opens a named modal. The month is announced and the selected date exposes its name and state. Enabled days are separate focus targets. |
| S11 | Applies | The locale and explicit week start order accessible weekday headings. Exact subdivision validation applies with `registerLocaleSubdivisions()`. The default fallback uses the territory prefix on devices without locale week data. |
| S12 | Adapted | KiForm receives one ISO range under the declared field name. |
| S13 | Adapted | KiForm checks the typed ISO constraints and exposes the field's error. |
| S14 | Adapted | KiForm restores the field's initial uncontrolled value. A controlled value remains host-owned. |
| S15 | Adapted | The generated raised-surface token paints the modal panel. |
| S16 | Adapted | The grid uses the theme direction. The platform traverses dates. |
| S17 | Adapted | Native increased contrast keeps the named today indicator visible. |
| S18 | Applies | The calendar opens directly without motion. |
| S19 | Adapted | Each date target measures at least 44 dp, with horizontal scrolling if needed. |
| S20 | Applies | Bounds disable both month controls when only one month is available. |
| S21 | Adapted | Disabled month controls expose their state and stay out of hardware traversal. |
| S22 | Adapted | The modal fits the window and allows vertical scrolling. |
| S23 | Adapted | The centered panel fits its contents where space permits. |
| S24 | Adapted | The calendar uses a centered modal instead of an anchored web popover. |
| S25 | Applies | Disabled month controls use the generated disabled ink and suppress activation. |
| S26 | Adapted | Native theme overrides supply the disabled ink. |
| S27 | Applies | Both disabled month actions use the increased-contrast disabled-ink token. |
| S28 | Not applicable | Native registers subdivision data locally and has no browser module downloads. |
| S29 | Not applicable | Native applies registered subdivision data locally without a deferred browser redraw during a press. |
| S30 | Adapted | The native input and change callbacks receive the ISO date once per commit. |
| S31 | Applies | `labelHidden` hides the label from view and keeps it as the field's accessibility label. |

### ki-time-input

[Web contract](../108-ki-time-input/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Localized editing commits precise minutes on blur. |
| S2 | Applies | An invalid time shows the configured error instead of help. |
| S3 | Adapted | The device traverses and activates available suggested times. |
| S4 | Adapted | Android Back or Escape, or iOS close, scrim or Accessibility Escape, preserves the edit and restores screen-reader focus. Hardware focus restoration belongs to the platform. |
| S5 | Adapted | A named expanded action opens a named modal list. Each option exposes selected state and participates in platform traversal. |
| S6 | Adapted | KiForm submits the canonical time. |
| S7 | Adapted | KiForm resets the initial uncontrolled time. A controlled value remains host-owned. |
| S8 | Adapted | The generated theme supplies selected fill and ink. |
| S12 | Not applicable | A2UI adapter mapping belongs to the native GenUI lot. |
| S13 | Applies | The picker action opens suggestions and a choice commits and closes. |
| S14 | Applies | `labelHidden` hides the label from view and keeps it as the field's accessibility label. |
| S15 | Applies | The shared parser reads the shorthand and blur commits the canonical time. |

### ki-time-slot-picker

[Web contract](../220-ki-time-slot-picker/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Activating an available slot shows the range and time zone. |
| S2 | Adapted | Enabled appointments participate in platform traversal and selection requires activation. |
| S3 | Adapted | The group names the full date and each option speaks the date and time and exposes availability. |
| S4 | Adapted | KiForm receives the original appointment start including its offset. |
| S5 | Adapted | The generated gap token sets the grid spacing. |
| S6 | Applies | Changing zone regroups dates across midnight. |
| S7 | Applies | Confirm reports the selected appointment's original start. |
| S8 | Adapted | The user activates a day and can find all booked times as disabled options. |
| S9 | Not applicable | Native pickers report validity through KiForm and expose no ElementInternals members. |
