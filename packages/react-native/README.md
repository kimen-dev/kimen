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

[Navigation and structure](navigation.md) covers the layouts, disclosures, tabs and stepper.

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
