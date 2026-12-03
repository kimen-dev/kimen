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

## Form composites

Select retains the choice on the reconciled React row. Unkeyed arrays
reconcile by position. Give `KiOption` rows stable keys when inserting,
removing or reordering them.

[Form composites and applicability](../../specs/281-react-native-form-composites/spec.md)

## Overlays and feedback

Import the component and the matching theme group by tag. Supply the alert's
and toast's glyph theme with `ki-icon`. A dismissible toast composes the pilot
quaternary button, so also supply `ki-button`, `ki-icon-button` and
`ki-spinner`.

```tsx
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, Text } from 'react-native';
import type { View } from 'react-native';
import { KiDrawer } from '@kimen/react-native/ki-drawer';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as drawer } from '@kimen/react-native/theme/onmars/ki-drawer';

function IncidentEditor() {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const opener = useRef<ComponentRef<typeof View>>(null);
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[drawer]}>
      <Pressable ref={opener} onPress={() => setOpen(true)} accessibilityRole="button">
        <Text>Edit incident</Text>
      </Pressable>
      <KiDrawer
        open={open}
        openerRef={opener}
        heading="Edit incident"
        placement="bottom"
        onKiClose={() => {
          if (dirty) return false;
          setOpen(false);
        }}
      >
        <Pressable onPress={() => setDirty(true)} accessibilityRole="button">
          <Text>Mark as edited</Text>
        </Pressable>
      </KiDrawer>
    </KimenThemeProvider>
  );
}
```

- **Dialog and drawer** accept React children and footer slots. Toggle `open`
  to present or close. Pass `openerRef` for screen-reader focus restoration
  and `initialFocus` to choose another first control. Hardware focus return
  is platform-owned. A fullscreen dialog offers a synchronous
  `onKiRequestClose` veto. Its `onKiClose` reports completion after the
  modal is dismissed and focus restoration runs. Android routes Back and hardware
  Escape through the modal close callback. On iOS, use the named close action,
  an enabled scrim or VoiceOver's accessibility escape. A bottom drawer's
  handle can request dismissal by swiping down. The same synchronous veto
  applies to each drawer close request. Set `modal={false}` for an inline
  drawer that leaves sibling controls available. Use a unitless string such
  as `size="128"` for dp. A size string can also use dp, px, rem (16 dp), or
  percent of the window axis.
- **Popover and tooltip** measure a React Native `Pressable` trigger.
  `<KiPopover for={<Pressable>…</Pressable>}>…</KiPopover>` uses `for` for
  the trigger and `children` for the panel. Localize its native close action
  through `closeLabel`. Use the `ki-tooltip` token group alongside `ki-popover`
  for rich appearance. A plain toggletip stays inline and its trigger toggles
  it closed. A plain tooltip receives its trigger as children
  and a supplementary `label`. Its long press reveals the preview and a
  normal tap runs the original action. For a rich tooltip, pass the trigger
  through `for` and supply `heading` and direct text children.
- **Pressable actions and popover triggers** are independently accessible.
  React Native delivers their `onPress` events through Pressability. An
  explicit `onAccessibilityTap` can provide an event-free accessibility action.
- **Alert and progress** use the current theme and scale native text. Alerts
  accept authored icon and action slots plus a localized dismiss label.
  Progress indicators use `label`, `value`, and `max`. Set `indeterminate`
  to announce activity while the completed fraction is unknown.
- **Toast and toaster** use `heading`, message children, and an optional
  Pressable or `KiButton` action. Add keyed toast children to a toaster and
  set `max` to cap the visible stack. The visible toast announces its title
  and message. A queued toast gets its full time when it appears. Mount
  the toaster inside the app's safe viewport on Android.

The theme provider selects light, dark, density and accessibility settings.
Reduced motion keeps overlays at their final positions. Modal surfaces
use the platform's safe area and scroll bodies that can accommodate
larger text.
