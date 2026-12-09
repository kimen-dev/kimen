# Native form composites

Import views by tag and supply matching token groups through the theme provider. Use the same brand for every group. The provider follows the system scheme, text scaling and accessibility preferences.

- Use `KiChip` for a filter, contextual action or removable value. A removable value exposes a separate action. In a reorderable `KiChipGroup`, drag a grip to the insertion marker or tap one grip to pick up a chip and another to place it. Assistive technology can also move an item earlier or later through localized actions. Each completed move calls `onKiReorder`. Give each child a stable React key.
- Use `KiSegmentedControl` with direct `KiSegment` children and the segmented-control token group. Give each segment a unique value. An icon-only segment needs an accessible label. Platform traversal follows reading order and activation changes selection.
- Use `KiRating` for a score, with half steps when `precision={0.5}`. Use `KiSlider` for a scalar or comma-separated interval. Adjust either with native accessibility actions. The slider's `onInput` reports a preview and `onChange` reports a release or a completed accessibility step.
- Use `KiSelect` for a single option or `KiCombobox` for searchable, custom or multiple choices. Both take direct `KiOption` children. Give dynamic Select rows stable React keys so a committed row can survive a reorder. Include the chip token group for combobox selections in multiple mode.
- Use `KiSearch` with direct `KiSearchSuggestion` children and an optional `results` slot. Use `onKiInput` to request suggestions and `onKiSearch` to run a query. With asynchronous suggestions, keep the `requestId` from `onKiInput` and pass it as `suggestionsRequestId` with that batch of children. Search ignores older batches. Fullscreen search exposes Back and Clear actions. Docked search presents options inline.
- Use `KiFilterBar` when search, time ranges, and named filters update one collection. Include the chip group of tokens for applied values and the segmented-control group for short ranges. Longer ranges and named filters use a native modal picker.

A Select option activates and closes the picker. Android Back or Escape, iOS accessibility escape, and the visible Close action dismiss it. The screen reader returns to the trigger. Within groups, Android Tab and D-pad, iOS Full Keyboard Access, and screen-reader swipe use the platform traversal order.

```tsx
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';

<KimenThemeProvider theme={selectNativeTheme} groups={[select]}>
  <KiSelect
    label="Region"
    value={region}
    onChange={({ value }) => setRegion(value)}
  >
    <KiOption value="eu">Europe</KiOption>
    <KiOption value="am">Americas</KiOption>
  </KiSelect>
</KimenThemeProvider>
```

## Submitting authored fields

Give a built-in field a `name` to include it in `KiForm` data. A Checkbox or Switch submits its authored value (default `"on"`) when checked. A checkbox group, list or multiple Combobox contributes repeated entries in selection or reading order as defined by the control. Required fields and custom errors block submission. For a required List with no selection, form validation and its error-summary action target the first enabled option. Readonly text remains in the payload. Wrap a group in `KiFormFieldset disabled` to disable its fields and actions while preserving their values.

Set an uncontrolled field's `defaultValue` or `defaultChecked` to seed it and restore it on reset. Reset restores the current app-supplied values of controlled fields, including a locally edited Search or List. Submission uses the value shown during editing. Use `type="submit"` or `type="reset"` for authored `KiButton` and `KiIconButton` actions. The default editor action uses the first submit button in current tree order. A disabled first button blocks this action. With no authored submit button, the editor submits directly through the controller. An explicit `KiButton` submitter can contribute its own `name` and `value`.

Register an authored field in a child of `KiForm` with `useKiFormField`. The app owns field values, validators, reset callbacks, and any file picker. Pass the picker descriptor's `name`, MIME `type`, byte `size`, and `uri`. Repeated field names become arrays in `onKiSubmit`. Use `layoutTarget` when the measured view differs from the field’s focus target.

Await `formRef.current?.getFormData()` for ordered entries and `formRef.current?.validate()` for validity. With `fieldGrid`, the form uses authored field order across and within rows. In a free-form layout, KiForm measures the committed native fields before reading, validating or submitting them. Fields with measurements follow visual reading order, from top to bottom and logical start to end. Fields without measurements keep their registration slot, and registration order breaks ties.

Pass the `onLayout` returned by `useKiFormField` to the measured view so a layout change during measurement can invalidate the pending read. Submission delivers `onKiSubmit` after validating the fields. A custom action can call `useKiForm()?.submit()`.

```tsx
import { KiForm, useKiFormField } from '@kimen/react-native/ki-form';
import type { KiNativeFormFile } from '@kimen/react-native/ki-form';

function Attachment({ file }: { file: KiNativeFormFile | undefined }) {
  useKiFormField({ name: 'attachments', value: file });
  return null;
}

<KiForm heading="Routes" onKiSubmit={({ values }) => saveRoutes(values)}>
  <Attachment file={routeCsv} />
  <Attachment file={routeMap} />
</KiForm>
```

Supply the form token group. In schema mode, the controller validates and reads schema values while editors are loading. Choice fields also need the select token group. Schema dates use a text editor. Authored date and attachment fields can use the host's picker and register its value with the same controller.


## Multiline character limits

`KiTextarea` uses the same soft default on web and native. On native, set
`maxlengthMode="hard"` to cap typing and pasting. Both modes validate
host-supplied drafts and expose a length error when the draft exceeds the maximum.
The maximum length error uses nonblank `errorText`, then nonblank
`maxlengthErrorText`, where `{max}` stands for the maximum, then the shared
default message. Default validation messages are in English whatever the
device language. Supply `errorText` for another language or
application-specific wording.
In hard mode, `TextInput.maxLength` handles typing, paste, selection, and IME.
Kimen normalizes CRLF and CR to LF when it receives the edit. The platform can
count the CR before normalization, so a three-unit limit can leave `A\n`
after pasting `A\r\nB`, one character earlier than on the web. The displayed
count and validation use the normalized value. An over-limit host draft stays
visible in full and reports an error. The temporary ceiling is the draft's
current length, so users can delete text or replace it with text of the same
length. The configured limit resumes as soon as the draft fits. The app owns
submission.
