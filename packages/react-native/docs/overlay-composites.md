# Native overlay composites

Import the selector from `@kimen/react-native/theme/<brand>` and component token
groups from `@kimen/react-native/theme/<brand>/<tag>`. Use the same brand from
`@kimen/tokens` for every group. The provider reselects the groups when the scheme,
density or device accessibility preferences change.

## Menu

Use `KiMenu` with `KiMenuItem` and optional `KiMenuGroup` children. Include the
`ki-menu` token group for the surface, groups and actions. Pass a native
`Pressable` to `anchor` for an anchored list. A menu with no anchor opens at the
bottom of the usable window. Supply stable, distinct `value` strings for
checkable items that retain their state across presentations.

When the menu has no explicit `label`, it uses the anchor’s accessible name.
Plain React Native `Text` can supply that name, including text returned by a
`Pressable` render function. Give the anchor an explicit accessible name or
set the menu’s `label` when its content is opaque to React Native text reading.
A canonical button used as an anchor opens the menu and still runs its authored
click callback. The menu supplies its disclosure state and activation.

```tsx
<KiMenu
  anchor={<Pressable accessibilityRole="button" accessibilityLabel="Sort"><Text>Sort</Text></Pressable>}
  filterLabel="Find a sorting option"
  onKiSelect={({ value, checked }) => updateSorting(value, checked)}
>
  <KiMenuGroup label="Sort by">
    <KiMenuItem type="radio" value="name" checked>File name</KiMenuItem>
    <KiMenuItem type="radio" value="date">Date modified</KiMenuItem>
  </KiMenuGroup>
  <KiMenuItem type="checkbox" value="descending">Descending</KiMenuItem>
</KiMenu>
```

Checkbox actions stay open. Command and radio actions close and report the
selection. Each enabled action is an individual focus stop in source order.
The native roles for checkable rows are checkbox and radio. The group label
stays out of hardware traversal. The filter announces the number of matches.

## Confirmation

Mount a pending `KiConfirmation` when the user needs to decide. Include the
`ki-confirmation`, `ki-dialog`, `ki-button`, `ki-spinner`, `ki-checkbox` and `ki-note`
groups. The pending request shows context, the refusal before approval and the
optional conversation checkbox. An approval runs once and shows the button's
loading state until the host supplies an outcome. The named close action leaves
the request pending and hides the dialog. A change to the action or state starts
a new presentation.

```tsx
<KiConfirmation
  heading="Delete this report?"
  action="delete_report"
  tone="danger"
  consequence="This deletion is permanent."
  approveLabel="Delete report"
  denyLabel="Keep report"
  onKiApprove={({ remember }) => deleteReport({ remember })}
  onKiDeny={() => keepReport()}
>
  <Text>Weekly report</Text>
</KiConfirmation>
```

## Floating action and action menu

`KiFab` uses the `ki-fab` group. A fixed FAB sits at the logical inline end
above the bottom safe area. It uses the provider’s safe-area snapshot, the
system safe area on iOS, or the shared estimate for an Android edge-to-edge
window. Supply `bottomInset` to replace the bottom safe-area edge while keeping
the inline edges. On iOS with automatic system insets, this value is a minimum
clearance. Pass a host snapshot if you need an exact override. Reserve clearance in
the scrolling content. For a collapsing extended FAB, pass a bounded vertical
offset from the host's scroll callback.

```tsx
<ScrollView
  onScroll={({ nativeEvent }) => setOffset(nativeEvent.contentOffset.y)}
  contentContainerStyle={{ paddingBottom: fabClearance }}
>
  {children}
</ScrollView>
<KiFab position="fixed" bottomInset={safeBottom} extended collapseOnScroll
  scrollOffset={offset} iconName="plus" label="Compose" onClick={compose} />
```

Import `@kimen/react-native/icons/plus` for that standalone FAB. A `KiFabMenu`
also needs the `ki-fab-menu` and `ki-fab-menu-item` groups. Author two to six
actions and give the trigger a localized label. Use `href` for a destination.
The provider routes safe relative links and React Native Linking handles
supported absolute links. The open stack sits at the bottom-end of the
modal safe area and scrolls above the close button when space runs out.
The `position` prop places the closed trigger. Use `bottomInset` for
additional host clearance inside the modal safe area. The list restores
screen-reader focus to its trigger after dismissal.
If the host sets `open` before the actions load, the request waits for the
minimum of two actions. The menu then opens and requests screen-reader focus
on its first action. Set `open={false}` to cancel the pending request.

```tsx
<KiFabMenu label="Create" position="fixed" bottomInset={safeBottom} onKiSelect={select}>
  <KiFabMenuItem value="report">New report</KiFabMenuItem>
  <KiFabMenuItem href="/drafts" value="drafts">Drafts</KiFabMenuItem>
</KiFabMenu>
```

## Notification feed

Supply the `ki-notification-center`, `ki-button`, `ki-icon-button`,
`ki-counter`, `ki-segmented-control`, `ki-avatar`, `ki-feature-icon` and
`ki-icon` groups for the feed. A standalone `KiNotification` uses the
`ki-notification`, `ki-notification-center`, `ki-avatar`, `ki-feature-icon` and `ki-icon` groups. Pass
`items` with stable IDs or author direct `KiNotification` children. Group names
are supplied by the host. A row is one named accessibility element, with
secondary actions in its accessibility action list. Sighted touch users get
visible buttons for those same actions. A feed action reports the action
value and the originating row ID. Row and bulk read events carry `readIds`
so the host can persist the change.

```tsx
<KiNotificationCenter onKiSelect={handleNotification}>
  <KiNotification value="release-14" heading="Release available" group="Today"
    actionLabel="Details">
    The release is ready to review.
  </KiNotification>
</KiNotificationCenter>
```

Supply a native `Pressable` to `for` to use an external bell. The disclosure
action uses the bell’s accessible name, including plain text nested in Views
returned by a render function. Give the bell an explicit `accessibilityLabel`
when its content is opaque to text reading.
Use the built-in bell when the feed should manage the unread count in the
invoker name.

## Show more

Include the `ki-show-more` group. Compose prose as strings or native Text and
pass literal newline-separated text for the code variant. The toggle appears
when the measured prose or logical code lines exceed the limit. The toggle
keeps one accessible control as it changes name and expanded state. The device
motion preference controls the transition.

```tsx
<KiShowMore variant="code" lines={3} onKiToggle={({ open }) => recordExpansion(open)}>
  {output}
</KiShowMore>
```

## Toast

Set `ki-toast-bg-image` to a `NativeGradient` to layer a linear gradient over
the toast fill. Increased Contrast and Reduce Transparency use the solid fill.
