# Kimen for React Native

Native React components for Expo Go and bare React Native on the New Architecture. Each component has its own entry and uses the same generated contract and token sources as Kimen for web.

```sh
npm install @kimen/react-native react-native-svg
```

In an Expo app, run `npx expo install react-native-svg` so that Expo picks the version for its SDK.

Browse every native component and review its device checklist in the [Expo Go gallery](https://github.com/kimen-dev/kimen/blob/main/tools/react-native-gallery/README.md).

Choose one native theme and the token groups your screen uses. This example uses a text button. Its loading ring paints with `ki-spinner`, which a screen needs only while a button is `loading`.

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

The themes registered in `@kimen/tokens` generate matching native entries.
Import the selector from `theme/<brand>` and the groups your screen uses from
`theme/<brand>/<component>`. Each theme includes light and dark schemes.
Apps can supply their own selector and matching groups to `KimenThemeProvider`
or pass token overrides to customize a reference theme.

For authored composites, include the groups used by their native children.
`KiTimeSlotPicker` uses `ki-button` and `ki-spinner` for confirmation,
`ki-segmented-control` for days, and `ki-select` and `ki-option` when the
picker offers multiple time zones. `KiWizard` uses `ki-stepper`, `ki-step`
and `ki-icon` for its progress display in addition to its card and form
groups. The generated GenUI registry includes these requirements.

The native contrast guarantee covers registered themes whose tokens pass the
build gate. The gate requires an opaque `ki-surface-base` in every scheme and
contrast mode. Apps that override component tokens are responsible for checking
contrast with their overrides. Calendar resolves its text ink against the
painted backdrop and preserves 4.5:1 when an app overrides its colors.

Install the matching `ki-icon` group when rendering a `KiIcon`. Register each
glyph with a side-effect import such as `@kimen/react-native/icons/x`. The app
owns native font registration and handles relative links through the provider's
`onNavigate` callback.

### Window safe-area insets

For full-window overlays and fixed controls, forward the insets from your app’s
existing safe-area provider to `KimenThemeProvider`. With
`react-native-safe-area-context` in the host app, the component that renders the
theme provider can read them with `useSafeAreaInsets()`.

```tsx
const { top, bottom, left, right } = useSafeAreaInsets();
const { isRTL } = I18nManager;

<KimenThemeProvider
  theme={selectNativeTheme}
  groups={groups}
  safeAreaInsets={{ top, bottom, start: isRTL ? right : left, end: isRTL ? left : right }}
>
  {children}
</KimenThemeProvider>
```

Pass all four edges from the same window snapshot. Use zero for an unobstructed
edge. Nested Kimen theme providers inherit the whole snapshot unless they supply
a complete replacement. On iOS, React Native’s core `SafeAreaView` lays out
overlay content inside the system safe area on open and on rotation. With
`safeAreaInsets`, the same content view spans the window and applies the host
snapshot as padding. The view and its children stay mounted through inset
source changes. [React Native SafeAreaView](https://reactnative.dev/docs/safeareaview)

On Android, a modal mounted with host insets requests edge-to-edge presentation.
Its window mode stays fixed when the host updates the snapshot. Edge-to-edge
modals apply full-window insets. Fitted modals use the system-fitted bounds.
When Android enforces edge-to-edge and the
host omits insets, Kimen reserves the measured status-bar height with a 24 dp
floor at the top and 48 dp at the bottom. Landscape windows also reserve 48 dp
on each inline edge. Estimates use the app window’s orientation, so a portrait
split-screen pane keeps its inline width. Theme spacing applies inside that clearance. Development builds
warn when an open modal uses the estimate. Pass the complete host snapshot
for exact device-specific bar and cutout bounds. Fitted Android windows use
system padding. [React Native DeviceInfo flag](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/ReactAndroid/src/main/java/com/facebook/react/modules/deviceinfo/DeviceInfoModule.kt#L103-L114)
· [Android system-bar dimensions](https://android.googlesource.com/platform/frameworks/base/+/android16-release/core/res/res/values/dimens.xml)

The [display primitives guide](https://github.com/kimen-dev/kimen/blob/main/packages/react-native/docs/display-primitives.md) covers avatar stacks, counter slots, loading placeholders and links.
The [display composites guide](https://github.com/kimen-dev/kimen/blob/main/packages/react-native/docs/display-composites.md) covers cards, records, empty results, images, lists, callouts, QR codes and metrics.
Give list rows a stable `key`. In an unkeyed array, identity follows React's reconciliation, so prepending a duplicate moves the visible selection to the row at the original position.

[Navigation and structure](https://github.com/kimen-dev/kimen/blob/main/packages/react-native/navigation.md) covers the layouts, disclosures, tabs and stepper.

For runtime JSON surfaces, see the [native GenUI guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/react-native-genui.md).
An enabled `KiButton` or `KiIconButton` with `expanded` exposes the applicable
disclosure action on Android. A composed button keeps the accessible name
calculated by React Native. Buttons, Menu, and Popover use the provider’s
`disclosureLabels.expand` and `disclosureLabels.collapse` to name the custom
actions. Supply localized text with `{name}` to place the trigger name in the
phrase. By default the operation precedes the name when it can be resolved.
The optional `expanded` and `collapsed` entries localize announcements of
standalone button state changes. A button with a destination keeps link
semantics when it receives `expanded`. [React Native accessibility actions](https://reactnative.dev/docs/accessibility#accessibility-actions)

## UI automation

Every component accepts `testID`, the identifier that Detox, Maestro and the
Expo automation tools use to find a view. It is set on the component's
outermost native view. An overlay such as `KiDialog`, `KiDrawer`, `KiMenu` or
`KiPopover` sets it on its surface while it is presented; give the trigger
your app renders its own `testID`. A `KiCalendarEvent` has no view of its own,
so the calendar sets its `testID` on the action that shows the event.

## Testing with Jest

The package ships ES modules. With `@react-native/jest-preset`, let Babel
transform it alongside React Native. This pattern works with npm, Yarn and
pnpm installs:

```js
// jest.config.js
module.exports = {
  preset: '@react-native/jest-preset',
  transformIgnorePatterns: [
    'node_modules/(?!(?:\\.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native(-community)?|@kimen/react-native)/)',
  ],
};
```

## Pointer hover

Mouse, trackpad and pen hover depends on native W3C pointer dispatch. Stock
React Native mobile builds have dispatch disabled. Touch activation, long
press and focus work through the existing native paths. [Android flag default](https://github.com/facebook/react-native/blob/v0.88.1/packages/react-native/ReactAndroid/src/main/java/com/facebook/react/config/ReactFeatureFlags.kt#L15-L24), [iOS flag default](https://github.com/facebook/react-native/blob/v0.88.1/packages/react-native/React/Base/RCTConstants.m#L29-L41)

To opt in, set the flag in the app's native startup code **before creating
the React Native surface**, then rebuild the app.

- Android sets `com.facebook.react.config.ReactFeatureFlags.dispatchPointerEvents = true` before the activity creates its React surface. [Android surface initialization](https://github.com/facebook/react-native/blob/v0.88.1/packages/react-native/ReactAndroid/src/main/java/com/facebook/react/runtime/ReactSurfaceView.kt#L71-L76)
- iOS calls `RCTSetDispatchW3CPointerEvents(YES)` from Objective-C startup code using `<React/RCTConstants.h>`. [iOS surface initialization](https://github.com/facebook/react-native/blob/v0.88.1/packages/react-native/React/Fabric/RCTSurfaceTouchHandler.mm#L148-L165)
- Expo Go uses the native settings built into its binary. Use an Expo development build to set the startup flag. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)

With dispatch enabled, eligible controls use theme hover paint, tooltips
use theme show and hide delays and stay open over the crossing area and
bubble. Citations and charts show passive previews, and earlier replies
reveal their actions. Activating a
citation opens its details. Activating a chart datum selects it.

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
- `KiCheckbox`, `KiRadio`, `KiSwitch` and `KiTreeItem` accept an optional `copyAction` beside the row. Supply a named `KiCopyButton` with the visible label as `value` and the application's `writeClipboard` callback. The row keeps its own activation gesture.
- `KiInput` and `KiTextarea` report `onInput({ value })` as a person edits and `onChange({ value })` on commit. The input accepts `start`, `end` and `action` content. The textarea supports `rows` and a character count.
- `KiNumberInput` reports numeric values through the same callbacks. Supply `lang` to override the device locale, `format` for display format and `steppers` to show separate increment and decrement buttons. The editor also exposes native adjustment actions.
- In a controlled `KiCombobox`, choosing an option with `value=""` reports an empty string. Echoing that value keeps the choice selected, including when the host continues to supply the previous value while saving. Pass `value={[]}` to clear any selection or `value={['']}` to restore the empty-valued choice. An independent `value=""` write also clears the field.

Labels, help and errors are exposed to assistive technology through native
accessibility. Supply localized `labelHint` with `required` for input, textarea and radio groups.
The hint becomes part of the accessible name. Use `customError` for host validation. Sizes and colors follow the theme, including
its dark scheme and increased-contrast modes. The platform handles hardware
Tab, Android D-pad, iOS Full Keyboard Access and screen-reader swipe traversal.

## Form composites

Select retains the choice on the reconciled React row. Unkeyed arrays
reconcile by position. Give `KiOption` rows stable keys when inserting,
removing or reordering them.

Both Select and Combobox use `KiOption label` for the displayed selection and matching, and `accessibilityLabel` for the spoken name. The picker preserves the row content and uses the text passed as children to provide the default display and search caption. The submitted option value comes from `value`, then authored text, then `label`. Use `value=""` to submit an empty string. Give custom trailing actions an `accessibilityLabel` or `label` if their names come from internal component state. An authored caption can name the action. The row name is the fallback.

A linked `KiListItem` reserves its trailing region for trailing actions. Tapping the region leaves the row's destination closed, including over passive content and disabled actions. For a composed action elsewhere inside the row, pass the same `disabled` value to the control and its `KiListItemAction` wrapper from `@kimen/react-native/ki-list-item`. The wrapper keeps the action mounted and consumes touches while disabled.

For custom `KiChip` content, supply `label` or `accessibilityLabel` to name its actions. Use `removeAriaLabel` to supply the full removal action name.

## AI leaf views

`KiCopyButton` uses `accessibilityLabel`, then an explicit `label`, then the accessible caption. A textless caption keeps the localized Copy default.

Import each view and its token group by tag. Supply the groups for any views
composed together. The same groups carry each brand's light, dark and preference
variants.

| View | Use |
| --- | --- |
| `KiCopyButton` | Pass the exact current `value` and an application-owned `writeClipboard` callback. The button keeps its accessible name while it announces the result. Add the button, icon and spinner token groups. |
| `KiCodeBlock` | Pass source as text children. Set `language` for TypeScript, JavaScript, JSON, or English or Spanish Gherkin highlighting. Long lines scroll horizontally unless `wrap` is set. Use `lineNumbers` and `highlight` to point to a line. On Android, use the Copy action to copy. On iOS, individual lines also support text selection. Enable Copy with `writeClipboard` and the copy button's token groups. |
| `KiContextMeter` | Pass `used`, `max` and optional `segments`. The breakdown opens inline, and an opt-in compaction action reports `onKiCompact`. Add the button group for trigger styling and the spinner group if compactable. |
| `KiReasoning` | Supply progress content as children. The summary announces status changes while collapsed. Add the icon group. |
| `KiToolCall` | Supply `input`, `output` and `error` as named content props. Set `open` for an explicit expansion choice. Use `passive` to show a static row while there is nothing to disclose. Use `onKiToolToggle` to follow reader activation and the retry and status callbacks for host actions. Add icon and spinner groups and the button group for Retry. Add the badge group to show the status as a badge, as on the web. |
| `KiPlan` and `KiPlanStep` | Pass structured `steps` or author direct step children for custom labels. The plan reports progress and changes to active steps. Steps with `detail` expand on activation. Add the icon group for detail, the spinner group for running marks, the progress group for running plan tracks, and the badge and button groups for proposal actions. |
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

Disclosure summaries stay independently focusable. iOS exposes expanded state
on panel triggers, and Android offers named actions to open and close the
panel. Suggestions and sources follow platform reading order. Clipboard
controls report `onKiCopyError` when the writer is absent, throws, or rejects.

Disclosure bodies stay mounted and hidden on collapse, preserving inline
drafts. A nested React Native `Modal` follows its owner's `visible` prop.
Collapsing the disclosure leaves a window with independent visibility open
until its owner dismisses it. Put a Close action inside the window and handle
Android Back through `onRequestClose`. Both paths should set `visible` to
`false`. [React Native Modal API](https://reactnative.dev/docs/modal)

When the app owns both states, gate the window's visibility on the
disclosure's `open` state and use the window's close handler to collapse the
disclosure as well. Update `open` from `onKiToolToggle` in `KiToolCall` or
`onKiToggle` in `KiReasoning` when the summary sends `{ open }`.
Initialization, changes to the `open` prop, and automatic expansion on
failure are silent.

## Conversation messages

Compose Markdown explicitly, as on the web. Plain strings in a `KiMessage` body stay literal for every role. Supply `KiMarkdown` as a child to format a reply.

```tsx
<KiMessage streaming={streaming}>
  <KiMarkdown streaming={streaming} srcText={reply} />
</KiMessage>
```

In a guarded GenUI spec, compose a registered `ki-markdown` node inside `ki-message`. Its destinations use the surface's `allowedUrlOrigins` policy.

Completion speech comes from plain authored text or the source of a directly composed `KiMarkdown`. When a custom component supplies the reply body, pass the full spoken reply as `KiMessage announcement`. Keep `streaming` enabled until that announcement is ready. `KiConversation replyAnnouncementLabel` localizes the generic “Assistant replied” notice for a reply with no declared speech source. Existing `announcementText` supplies the spoken body after the author name.

When a native conversation announces a completed reply, it includes the state of Markdown tasks. Pass `taskCheckedLabel` and `taskUncheckedLabel` to `KiMarkdown` to localize the spoken states. The defaults are “Checked” and “Unchecked”.

## Overlays and feedback

When reusing a `KiDialog`, remember the `openingId` from `onKiOpen` and
compare it with the ID from `onKiClose` before updating the active decision.
Both callbacks receive their detail object directly. In fullscreen,
`onKiRequestClose` receives the same ID and can return `false` to veto the
dismissal.

Use `description` for a short visible summary. The dialog also exposes it
through `accessibilityHint` on the dialog and its initial header target.
VoiceOver speaks the hint when hints are enabled, and the summary remains
available in the dialog content.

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
  a percentage of the usable window axis after all four insets. Percentages set
  the side width or cap the bottom height so shorter content stays compact. Layout
  updates when the window rotates or resizes.
- **Popover and tooltip** measure a React Native `Pressable` trigger.
  `<KiPopover for={<Pressable>…</Pressable>}>…</KiPopover>` uses `for` for
  the trigger and `children` for the panel. Localize its native close action
  through `closeLabel`. Use the `ki-tooltip` token group alongside `ki-popover`
  for rich appearance. A plain toggletip stays inline and its trigger toggles
  it closed. A plain tooltip receives its trigger as children
  and a supplementary `label`. A touch hold or Android hardware focus reveals
  the preview. On hosts that deliver pointer events, mouse and pen hover also
  reveal it. Moving onto the preview keeps it visible until the pointer leaves.
  A tap runs the original action. The tooltip also accepts a
  `KiButton` or `KiIconButton` trigger. For a rich tooltip, pass the trigger
  through `for` and supply `heading` and direct text children.
- **Pressable actions and popover triggers** are independently accessible.
  React Native delivers their `onPress` events through Pressability. An
  explicit `onAccessibilityTap` can provide an event-free accessibility action.
- **Alert and progress** use the current theme and scale native text. Alerts
  accept authored icon and action slots plus a localized dismiss label.
  Progress indicators use `label`, `value`, and `max`. Pair determinate progress
  with visible value text that updates together with the accessible value.
  Set `indeterminate` to announce activity while the completed fraction is unknown.
- **Toast and toaster** use `heading`, message children, and an optional
  Pressable or `KiButton` action. Add keyed toast children to a toaster and
  set `max` to cap the visible stack. The visible toast announces its title
  and message. A queued toast gets its full time when it appears. Mount
  `KiToaster` as the last child of the app's full-window root View (outside
  scrolling or clipped content) so its absolute, nonmodal outlet
  spans the window. Forward the window safe-area insets to the theme provider.
  The outlet passes touches through to the screen beside the notifications.

The theme provider selects light, dark, density and accessibility settings.
Reduced motion keeps overlays at their final positions. Modal surfaces
use the platform's safe area and scroll bodies that can accommodate
larger text.

### Tooltip device verification

On Android, check that hardware focus on a standalone trigger and on Bold in
a ButtonGroup shows its tooltip and that moving focus away dismisses it.
On iPhone, check the same controls with Full Keyboard Access and verify that
VoiceOver reads the hint and a touch hold still reveals the tooltip. The
default iPhone Fabric build gates View focus and blur events behind the
internal `enableImperativeFocus` flag. `focusable` allows the view to receive
focus and does not enable those events. [Fabric focus implementation](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1877-L1903)
· [Feature flag defaults](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/ReactCommon/react/featureflags/ReactNativeFeatureFlagsDefaults.h#L160-L162)

### Copy control pointer verification

CopyButton and CodeBlock use quaternary hover paint when the app’s native
build dispatches pointer events. Default React Native 0.88 Android and iOS
builds omit hover delivery. On a device with pointer dispatch enabled, use a
mouse to enter and leave both copy actions. Compare their colors with a
quaternary button, then check press feedback on a default build.
[Android pointer dispatch flag](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/ReactAndroid/src/main/java/com/facebook/react/config/ReactFeatureFlags.kt)
· [iOS pointer handler](https://github.com/react/react-native/blob/v0.88.1/packages/react-native/React/Fabric/RCTSurfaceTouchHandler.mm#L162-L164)

### Keyboard and screen-reader focus

Pass `onDismissFocus` to an inline `KiAlert` or standalone `KiToast` to focus the
next control owned by the screen. On iOS, an explicit dismiss action or
VoiceOver escape on a toast requests the handoff even without a focus event.
When the app dismisses an alert by changing its prop, the app owns the handoff
if iOS has supplied no focus event. [React Native iOS focus events](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1739)
`KiToaster` requests screen-reader focus on the next visible dismiss action and
calls the same hook for the screen-owned keyboard handoff, even when a
dismiss action remains. An editor target can use its React Native
`TextInput` ref. On stock React Native 0.88, a generic `View` or `Pressable`
does not support imperative hardware focus. The OS handles traversal for
those controls. Android arrow destinations use `nextFocus*`, and tabs and
radio options select on activation.

`KiPopover`, `KiMenu`, `KiFabMenu`, and `KiUserMenu` accept a `portal` function. Mount its content in your
screen's full-window overlay host so the anchored panel shares keyboard and
screen-reader traversal with neighboring controls. The content retains the
theme of the declaring component, including any local overrides. Dialogs and modal drawers
use the native modal window.

Use the named close action, Android Back, or VoiceOver's escape gesture to
dismiss an overlay. A tooltip inside a modal handles the first Android Back
while its preview is visible. Localize the tooltip's accessibility action with
`closeLabel`. On opening a loaded FAB menu, `onKiOpen` runs after the first
action receives its screen-reader focus request.

### Accessible names in composed content

Use `questionLabel` on `KiCheckboxGroup` and `KiRadioGroup` for the text of a
question rendered elsewhere on the screen. The group combines that text with
its own label, and each option keeps its individual name.

A single direct `KiLink` child with an `href` supplies the route, appearance,
content, and focus stop of an outer `KiLink`. A direct native `Pressable` or
`Text` link can also run the app router through its own press handler. The
outer link's destination and content provide the fallback when the child is absent.

On Android, forward keyboard focus from the selected tab reaches its named
passive panel. On iOS, VoiceOver reads the panel name as a heading. Full
Keyboard Access skips the passive heading. Panels with controls keep those
controls in the focus order. [React Native iOS focus eligibility](https://raw.githubusercontent.com/react/react-native/v0.88.1/packages/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm#L1435)

Table values include the available row and column names, and cell controls
keep their own activation.

## Data and time views

See [date and time composites](https://github.com/kimen-dev/kimen/blob/main/packages/react-native/docs/date-time-composites.md) for localized entry, appointments and form integration.

Import each view from its own entry. Add the following groups from your selected theme.

| Views | Groups |
| --- | --- |
| `KiFormatDate`, `KiFormatNumber`, `KiRelativeTime` | Semantic theme only |
| `KiMeter` | `ki-meter`, `ki-icon` |
| `KiSparkline` | `ki-sparkline` |
| `KiTimeline`, `KiTimelineItem` | `ki-timeline`. Details use `ki-button` and `ki-spinner`. Icon markers also use `ki-icon` and a registered glyph. |
| `KiPagination` | `ki-pagination`, `ki-button`, `ki-icon` |
| `KiCalendar`, `KiCalendarEvent` | `ki-calendar`, `ki-button`, `ki-spinner` |

Formatting text can sit inside the app's `Text` and inherit its typography. Pass an explicit date locale when the app language differs from the device.

`KiRelativeTime` and `KiTimelineItem` use `Intl.RelativeTimeFormat` for relative wording. When the runtime provides the formatter, `KiRelativeTime` with `sync` refreshes at wording boundaries while the app is active. Its accessible name gives the absolute date. On stock React Native 0.88 Hermes, both views show a localized absolute date from first render, including in both `numeric` modes and with `sync` enabled. [Hermes Intl constructors](https://raw.githubusercontent.com/meta/hermes/hermes-v260318099.0.5/lib/VM/JSLib/Intl.cpp#L1613-L1643)

On iOS Hermes, `KiFormatNumber` can display the platform’s converted measurement when Foundation prevents compact formatting in the requested unit. A US device can show `37 mi` for `59320` meters with compact notation and zero fraction digits.

Use `KiMeter` with `variant="bullet"` and a `target` to show a measurement against a benchmark. Pass `label` to name the reading and `unit` for the displayed unit. For a supporting trend, use a short sequence in `KiSparkline` and describe the period and finding. Its neutral ink follows the selected theme scheme.

```tsx
<KiPagination page={page} pages={12} onKiPageChange={({ page }) => setPage(page)} />

<KiCalendar date="2026-11-18" view="week" locale="es-ES" onKiEventActivate={({ id }) => openEvent(id)}>
  <KiCalendarEvent eventId="release" heading="Release review" start="2026-11-18T14:30" />
</KiCalendar>
```

Timeline orders declared `KiTimelineItem` rows newest first, with stable ties and undated rows last. Set `order="oldest-first"` to reverse dated chronology. Arrays and transparent fragments participate in that order. Explicit React keys preserve disclosure across row edits. Unkeyed rows are identified by their date and readable summary. Rows rendered inside custom components, Suspense or Activity keep their enclosing React boundary, so place those boundaries in the desired order. Connectors use each row’s measured position in the shared vertical stack.

Timeline keeps initial history silent, including when a pending summary resolves. New rows enter a 200 ms batch at registration. At delivery, each surviving row contributes the visible text of its committed summary. The batch reads the visible Suspense branch, including direct thenables, thenables in child arrays and fragments, and nested boundaries. Put Suspense around the row to announce the resolved content when the row mounts. Put Suspense around a summary paragraph to give its branches independent visibility. The reader skips hidden Activity content and uses pre-transform layout size to identify fully clipped views and authored Text paragraphs. It follows descendants of `display: 'contents'` views and supports plain text and rich summaries. Write inline spans inside a Text paragraph. Paragraphs receive the Timeline summary tokens as defaults, and explicit Text styles take precedence. Later edits stay silent.

The marker and details slots accept strings, numbers, and fragments containing text. Native wraps inline text for you. Collections of null, undefined, and boolean entries leave the slot empty.

Pagination leaves page state with the app. A synchronous `false` from `onKiPageChange` cancels routing for that activation.

Each supplied Pagination child reserves its place, including children inside fragments. A child that manages its own presence can call `usePaginationSlotPresence` from `@kimen/react-native/ki-pagination`. Passing `false` hides that child while it stays mounted. Passing `true` or unmounting the reporter restores its default presence. Pagination shows its generated controls when no authored child is present.

```tsx
import { KiButton } from '@kimen/react-native/ki-button';
import { KiPagination, usePaginationSlotPresence } from '@kimen/react-native/ki-pagination';
import { useState } from 'react';

function NextResults({ onNext }: { onNext: () => void }) {
  const [available, setAvailable] = useState(true);
  usePaginationSlotPresence(available);
  return (
    <KiButton
      onClick={() => {
        onNext();
        setAvailable(false);
      }}
    >
      Next results
    </KiButton>
  );
}

<KiPagination
  page={page}
  pages={12}
  onKiPageChange={({ page: nextPage }) => setPage(nextPage)}
  next={<NextResults onNext={() => setPage(page + 1)} />}
/>;
```

Calendar emits the visible interval with an exclusive end. In month view, additional events expand in the day cell. Android Tab and D-pad, iOS Full Keyboard Access and screen-reader swipe traverse individual actions. Selecting a day or page requires activation.

For exact validation of weekday subdivision overrides on devices without locale week data, import `registerLocaleSubdivisions` from `@kimen/react-native/locale-subdivisions` and call it once before rendering Calendar. See [exact locale subdivisions](https://github.com/kimen-dev/kimen/blob/main/packages/react-native/docs/date-time-composites.md#exact-locale-subdivisions).
