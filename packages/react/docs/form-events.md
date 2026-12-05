# Form events in @kimen/react

Use React's `onInput` for standard `input` and the typed `onKi*` callbacks
for custom events. To listen for standard `change` directly, attach a
`change` listener to the element through its ref. Browser-generated
`input` events from typing or toggling are composed and can cross a
shadow boundary. When a test dispatches an `input` event on an inner
control, set both `bubbles: true` and `composed: true` to simulate that path.

| Control | `input` | `change` and commit events |
| --- | --- | --- |
| `KiInput`, `KiTextarea`, `KiCheckbox`, `KiSwitch` | Native edit or toggle event | The host re-dispatches the native commit as a composed `change`. |
| `KiRadioGroup` | Native event from the selected radio | The group dispatches a composed `change` on selection. |
| `KiCheckboxGroup` | Bubbles from the checkbox | The checkbox's composed `change` bubbles. The group emits `ki-change` with the full selection. |
| `KiSelect`, `KiSlider` | The host dispatches a composed `input` when the selection or value moves. | The host dispatches a composed `change` when the value is committed. |
| `KiNumberInput` | Native typing, plus a composed host event for a step or a value adjusted on commit | The host dispatches composed `change` for a step or a changed committed value. |
| `KiRichTextEditor` | Native events for browser edits the editor accepts, plus composed host events for edits the editor applies | The host dispatches composed `change` when focus leaves after an edit changed the value. |
| `KiPromptInput` | Native draft edits and file picker selections, plus composed host events for editor actions such as inserting a mention, undoing an edit or clearing after submit | No host `change`. A send emits `ki-submit`. |
| `KiCombobox` | Use `onKiInput` for the `ki-input` query event. The inner native `input` stops at the editor. | The host dispatches composed `change` when the selection changes. |
| `KiTimeInput` | Draft input stays inside the control. | The host dispatches composed `change` and `ki-change` for a changed committed time. |
| `KiSearch` | Native typing and debounced `ki-input` | No host `change`. Use `ki-search` and `ki-clear` for search actions. |
| `KiCodeInput` | Native typing and a composed `input` on normalized paste. `ki-input` reports the code. | No host `change`. `ki-complete` reports a complete code. |
| `KiDatePicker` | Native typing in the date editor | No host `change`. `ki-change` reports a changed committed date. |
| `KiFileUpload` | A file dialog selection can send native `input` from the hidden picker. | The picker's native `change` stays in the shadow tree. Use `ki-files-add`, `ki-file-remove`, and `ki-file-cancel` for file actions. |
| `KiTimeSlotPicker` | Time zone selection can bubble `input` from the inner select. Picking a slot emits `ki-change`. | The inner select's `change` stops at the picker. Use `ki-confirm` for confirmation. |
| `KiButton`, `KiColorPicker`, `KiList`, `KiRating` | No `input` for the control's own value changes | Use `ki-change` for toggle buttons, color changes, list selection, and rating changes. |
