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
`ki-confirmation`, `ki-dialog`, `ki-button`, `ki-spinner` and `ki-checkbox`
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
above the bottom safe area. Supply `bottomInset` on an edge-to-edge screen
whose parent does not already consume the inset. Reserve clearance in the
scrolling content. For a collapsing extended FAB, pass a bounded vertical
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

The `ki-notification-center` group themes the bell, filters and feed. Pass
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

Supply a native `Pressable` to `for` to use an external bell. Use the built-in
bell when the feed should manage the unread count in the invoker name.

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
