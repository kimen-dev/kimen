# Native navigation and structure

Import each view from its own `@kimen/react-native/ki-*` entry. Select a theme from `@kimen/react-native/theme/<brand>`. Use the same brand for all component groups.

| Component | Theme groups used by the view | Authoring |
| --- | --- | --- |
| `KiStack` | Semantic theme | Set `direction`, `gap`, `align`, `justify` and `wrap`. Give a direct child `flexGrow` to take free space. |
| `KiGrid` | Semantic theme | Set fixed `columns` or supply `minColumn` for automatic tracks. Positive dp, px and rem lengths are supported. Add `data-span={2}` to a direct child to let it use two tracks. |
| `KiPageHeader` | `ki-page-header` | Supply `heading` and optional `description`. Pass native breadcrumb, action, meta and tab content in the named props. Expansive text wraps and actions move below the title in compact space. |
| `KiButtonGroup` | `ki-button-group` and the groups for its pilot buttons | Pass direct `KiButton` or `KiIconButton` children. Use `attached` for abutting actions and `size` to size all members. A toolbar can contain an authored native separator. |
| `KiDetails`, `KiAccordion` | `ki-details`, `ki-icon`, plus `ki-accordion` for the group | Supply text in `summary` or native content in `summarySlot`. `onKiToggle` receives `{ open }`. Put related entries directly inside an `exclusive` accordion for single-open behavior. Named disclosures share exclusivity within a theme provider. |
| `KiTabs`, `KiTab`, `KiTabPanel` | `ki-tabs`, `ki-tab`, `ki-tab-panel` | Give each tab a visible label and pair it with the panel of the same `value`. Supply `accessibilityLabel` when a native element renders the label, so both tab and panel have the same name. Tab activation calls `onKiChange` with `{ value }`. Use `variant` and `iconLayout` to choose icon and indicator placement. |
| `KiStepper`, `KiStep` | `ki-stepper`, `ki-step`, `ki-icon` | Author steps in task order and mark the active step as `current`. A `done` step can link through `href`. An authored native link owns its own route. Use label props to localize states and progress. |

```tsx
import { Text } from 'react-native';
import { KiTab } from '@kimen/react-native/ki-tab';
import { KiTabPanel } from '@kimen/react-native/ki-tab-panel';
import { KiTabs } from '@kimen/react-native/ki-tabs';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-tab';
import { tokens as panel } from '@kimen/react-native/theme/onmars/ki-tab-panel';
import { tokens as tabs } from '@kimen/react-native/theme/onmars/ki-tabs';

export function SettingsSections() {
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[tabs, tab, panel]}>
      <KiTabs label="Settings" value="email">
        <KiTab value="email">Email</KiTab>
        <KiTab value="notifications">Notifications</KiTab>
        <KiTabPanel value="email"><Text>Email settings</Text></KiTabPanel>
        <KiTabPanel value="notifications"><Text>Notification settings</Text></KiTabPanel>
      </KiTabs>
    </KimenThemeProvider>
  );
}
```

Android Tab and D-pad, iOS Full Keyboard Access, and screen-reader swipe gestures traverse controls in reading order. Activation selects a tab. Disclosure buttons expose their expanded state and keep collapsed content mounted but hidden. Steppers expose the current position and total as an accessibility value, with a disclosure for compact horizontal layouts. Collapsing disclosures or switching panels is immediate.

See the [applicability matrices](../../specs/284-react-native-navigation/spec.md#native-applicability) for the corresponding web scenarios.
