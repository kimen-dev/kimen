# Kimen for React Native

Native React components for Expo Go and bare React Native on the New Architecture. Each component has its own entry and uses the same generated contract and token sources as Kimen for web.

Choose one native theme and the token groups your screen uses. This example uses a text button and its loading ring.

```tsx
import { KiButton } from '@kimen/react-native/ki-button';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

export function SaveAction({ label, onSave }: { label: string; onSave: () => void }) {
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[button, spinner]}>
      <KiButton onClick={onSave}>{label}</KiButton>
    </KimenThemeProvider>
  );
}
```

For Material 3, import the selector and groups from `theme/material3`. Install the matching `ki-icon` group when rendering a `KiIcon`. Register each glyph with a side-effect import such as `@kimen/react-native/icons/x`. The app owns native font registration and handles relative links through the provider's `onNavigate` callback.

The [display primitives guide](docs/display-primitives.md) covers avatar stacks, counter slots, loading placeholders and links.

The package is private during device review. [Foundation spec](../../specs/277-react-native-foundation/spec.md) · [Component recipe](../../specs/277-react-native-foundation/plan.md#recipe-for-native-components)

## Form fields

Import the view and its token group from separate entries. For a group, also
provide the matching option tokens. The app supplies committed values and
chooses how to store, validate and submit them.

```tsx
import { useState } from 'react';
import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiCheckboxGroup } from '@kimen/react-native/ki-checkbox-group';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as checkboxGroup } from '@kimen/react-native/theme/onmars/ki-checkbox-group';

export function Regions() {
  const [values, setValues] = useState(['eu']);
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[checkbox, checkboxGroup]}>
      <KiCheckboxGroup label="Regions" value={values} onKiChange={({ value }) => setValues(value)}>
        <KiCheckbox value="eu">Europe</KiCheckbox>
        <KiCheckbox value="am">Americas</KiCheckbox>
      </KiCheckboxGroup>
    </KimenThemeProvider>
  );
}
```

- `KiCheckbox` and `KiSwitch` report `onChange({ checked })`. A checkbox also supports `indeterminate`. A switch can display a separate trailing value with `end`.
- `KiCheckboxGroup` uses each child's initial checked state when `value` is omitted. Pass `[]` to clear the selection. `KiRadioGroup` accepts direct `KiRadio` children and reports a new choice with `onChange({ value })`. Each enabled option has its own native focus stop. Activation changes selection.
- `KiInput` and `KiTextarea` report `onInput({ value })` as a person edits and `onChange({ value })` on commit. The input accepts `start`, `end` and `action` content. The textarea supports `rows` and a character count.
- `KiNumberInput` reports numeric values through the same callbacks. Supply `lang` to override the device locale, `format` for display format and `steppers` to show separate increment and decrement buttons. The editor also exposes native adjustment actions.

Labels, help and errors are exposed to assistive technology through native
accessibility. Supply localized `labelHint` with `required` for input, textarea and radio groups.
The hint becomes part of the accessible name. Use `customError` for host validation. Sizes and colors follow the theme, including
its dark scheme and increased-contrast modes. The platform handles hardware
Tab, Android D-pad, iOS Full Keyboard Access and screen-reader swipe traversal.

[Forms behavior and applicability](../../specs/280-react-native-forms/spec.md)

## AI leaf views

Import each view and its token group by tag. Supply the groups for any views
composed together. The same groups carry each brand's light, dark and preference
variants.

| View | Use |
| --- | --- |
| `KiCopyButton` | Pass the exact current `value` and an application-owned `writeClipboard` callback. The button keeps its accessible name while it announces the result. Add the button, icon and spinner token groups. |
| `KiCodeBlock` | Pass source as text children. Long lines scroll horizontally unless `wrap` is set. Use `lineNumbers` and `highlight` to point to a line. On Android, use the Copy action to copy. On iOS, individual lines also support text selection. Enable Copy with `writeClipboard` and the copy button's token groups. |
| `KiContextMeter` | Pass `used`, `max` and optional `segments`. The breakdown opens inline, and an opt-in compaction action reports `onKiCompact`. Add button and spinner groups if compactable. |
| `KiReasoning` | Supply progress content as children. The summary announces status changes while collapsed. Add the icon group. |
| `KiToolCall` | Supply `input`, `output` and `error` as named content props. Set `open` for an explicit expansion choice and use the retry and status callbacks for host actions. Add icon and spinner groups and the button group for Retry. |
| `KiPlan` and `KiPlanStep` | Pass structured `steps` or author direct step children for custom labels. The plan reports progress and changes to active steps. Steps with `detail` expand on activation. Add the icon group for detail and the button and spinner groups for proposal actions. |
| `KiSources` and `KiSource` | Pass direct sources in reading order. Give links a `sourceTitle` and `href`, or supply a local `snippet`. Use both source groups for cards and add the icon group for the disclosure. Relative references go to the provider's router. |
| `KiSuggestions` and `KiSuggestion` | Pass a group `label` and title text children. Handle `onKiSelect` or supply an application-owned `composer`. In fill mode the composer receives the title and focus. Return `false` from `onKiSelect` to keep control of both. |
| `KiCheckpoint` | Pass the checkpoint label and time. Set `restorable` with `checkpointId` to offer inline confirmation. Handle `onKiRestore` to perform the restore. Add the icon group and button and spinner groups for the action. |

```tsx
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import type { KiCopyButtonProps } from '@kimen/react-native/ki-copy-button';

export function CopyInvite({
  invite,
  writeClipboard,
}: {
  invite: string;
  writeClipboard: NonNullable<KiCopyButtonProps['writeClipboard']>;
}) {
  return <KiCopyButton value={invite} label="Copy invite" writeClipboard={writeClipboard} />;
}
```

All disclosure actions expose expanded state and keep their summary independently
focusable. Suggestions and sources follow platform reading order. Clipboard
controls report `onKiCopyError` when the writer is absent, throws, or rejects.

Collapsed disclosure bodies stay mounted to preserve child state. A React Native
`Modal` inside a body opens a separate window whose visibility the app owns.
For host-driven transitions, pass the same host state to the disclosure's
`open` prop and to `<Modal visible={open}>`. Components that emit
`onKiToggle` also let the host follow summary activation.
`KiToolCall` summary activation updates its inline disclosure. Use a
host-owned trigger and visibility state for a tool call's overlay.

See [spec 286](../../specs/286-react-native-ai-leaves/spec.md) for native behavior
and the inherited web scenarios.
