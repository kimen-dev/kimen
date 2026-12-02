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

The package is private during pilot device review. [Foundation spec](../../specs/277-react-native-foundation/spec.md) · [Component recipe](../../specs/277-react-native-foundation/plan.md#recipe-for-native-components)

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

Give each `KiTimelineItem` in a live feed a stable React key. The feed announces newly inserted keyed rows and keeps disclosures with their events using React’s normalized key scope. Equal keys in different child arrays identify separate rows. A normalized key counts only when the leaf is authored (`.$…` in a flat feed). Positional keys such as `.0` and `.1:0` stay silent even if you pass the result of `Children.toArray`. Those rows reset their disclosures when the roster changes.

Pagination leaves page state with the app. A synchronous `false` from `onKiPageChange` cancels routing for that activation.

An authored pagination slot counts as present when it contains a React element, even if that element’s component returns `null`. Put the condition at the slot boundary (`{show && <Authored />}`) so generated actions can appear while the authored action is absent.

Calendar emits the visible interval with an exclusive end. In month view, additional events expand in the day cell. Android Tab and D-pad, iOS Full Keyboard Access and screen-reader swipe traverse individual actions. Selecting a day or page requires activation.

[Native data and time contract](../../specs/288-react-native-data-leaf/spec.md)
