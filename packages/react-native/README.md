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

## Data and time views

Import each view from its own entry. Add the following groups from your selected theme.

| Views | Groups |
| --- | --- |
| `KiFormatDate`, `KiFormatNumber`, `KiRelativeTime` | Semantic theme only |
| `KiMeter` | `ki-meter`, `ki-icon` |
| `KiSparkline` | `ki-sparkline` |
| `KiTimeline`, `KiTimelineItem` | `ki-timeline`. Details use `ki-button` and `ki-spinner`. Icon markers also use `ki-icon` and a registered glyph. |
| `KiPagination` | `ki-pagination`, `ki-button`, `ki-spinner`, `ki-icon` |
| `KiCalendar`, `KiCalendarEvent` | `ki-calendar`, `ki-button`, `ki-spinner` |

Formatting text can sit inside the app's `Text` and inherit its typography. Pass an explicit date locale when the app language differs from the device. Relative time with `sync` refreshes at wording boundaries while the app is active. Its accessible name gives the absolute date.

Use `KiMeter` with `variant="bullet"` and a `target` to show a measurement against a benchmark. Pass `label` to name the reading and `unit` for the displayed unit. For a supporting trend, use a short sequence in `KiSparkline` and describe the period and finding. Its neutral ink follows the selected theme scheme.

```tsx
<KiPagination page={page} pages={12} onKiPageChange={({ page }) => setPage(page)} />

<KiCalendar date="2026-11-18" view="week" locale="es-ES" onKiEventActivate={({ id }) => openEvent(id)}>
  <KiCalendarEvent eventId="release" heading="Release review" start="2026-11-18T14:30" />
</KiCalendar>
```

Give each `KiTimelineItem` a stable React key. Keep the keys of its enclosing groups stable so React can preserve each row when groups move. Disclosure belongs to the mounted row. React reconciles the supplied tree as it would in a plain `View`. Sort your data before rendering rows to control chronology. The native `order` prop is accepted for contract parity. Connectors use registration order, then measured positions for rows in the shared vertical stack. Timeline batches announcements for rows that mount after the first commit. Without stable keys, React reuses rows by position. Replacing the content at a reused position can retain its expanded details and stays silent. Suspense and Activity can hide or reveal retained rows without resetting their details.

Timeline observes committed text and speaks only rows that are still registered when the batch is delivered. An initial summary stays quiet on first layout. A stable summary that changes after that layout, such as a Suspense placeholder resolving to its text, can announce once. A newly inserted row uses its first committed text. Put Suspense around the row when its loading fallback should stay outside the live feed. Author nested text in the marker and details slots inside native `Text`. Direct string and number values are wrapped for you.

Pagination leaves page state with the app. A synchronous `false` from `onKiPageChange` cancels routing for that activation.

An authored pagination slot counts as present when it contains a React element, even if that element’s component returns `null`. Put the condition at the slot boundary (`{show && <Authored />}`) so generated actions can appear while the authored action is absent.

Calendar emits the visible interval with an exclusive end. In month view, additional events expand in the day cell. Android Tab and D-pad, iOS Full Keyboard Access and screen-reader swipe traverse individual actions. Selecting a day or page requires activation.

[Native data and time contract](../../specs/288-react-native-data-leaf/spec.md)
