# Native navigation composites

Import each view and its theme group by tag. Supply the groups for the active brand to `KimenThemeProvider`. Breadcrumb and tree items consume the parent’s group. Mobile navigation and carousel items have their own groups. Glyphs supplied by the app belong in side-effect imports such as `import '@kimen/react-native/icons/home'`.

## Breadcrumb

Place `KiBreadcrumbItem` children in hierarchy order. The final level is current text. Ancestors with an `href` are links. Relative routes use the provider’s `onNavigate` and supported absolute URLs open through React Native Linking. Use `maxItems` to collapse the middle levels into a modal. Localize `moreLabel`, `closeLabel` and `currentLabel` for the app. A modal restores screen-reader focus to the overflow action after dismissal.

```tsx
<KiBreadcrumb label="Project path" maxItems={4}>
  <KiBreadcrumbItem href="/workspace">Workspace</KiBreadcrumbItem>
  <KiBreadcrumbItem href="/workspace/projects">Projects</KiBreadcrumbItem>
  <KiBreadcrumbItem>Settings</KiBreadcrumbItem>
</KiBreadcrumb>
```

## Mobile navigation

Place the bar after the app’s content, inside its bottom layout. Pass the host window’s `safeAreaInsets` as `bottom`, `start` and `end`. Destination activation calls `onDestinationSelect`, or the provider’s `onNavigate` when the callback is omitted. The host sets each tab’s `current` prop as routes change. The bar disappears while the software keyboard is shown. Give each tab a visible label and use `countLabel` to localize unread counts. Include the `ki-counter` token group when a tab has a count.

```tsx
<KiMobileNav safeAreaInsets={{ bottom, start, end }} onDestinationSelect={setRoute}>
  <KiMobileNavItem href="/home" iconName="house" current={route === '/home'}>Home</KiMobileNavItem>
  <KiMobileNavItem href="/search" iconName="search" current={route === '/search'}>Search</KiMobileNavItem>
  <KiMobileNavItem href="/inbox" iconName="inbox" current={route === '/inbox'} count={3}>Inbox</KiMobileNavItem>
</KiMobileNav>
```

Use the fixed variant for an edge-to-edge surface and the floating variant for an inset surface. In onmars the label and whole tab show selection. Material 3 uses its selected icon pill. Both use platform traversal and keep every tab at least 48 dp.

## Carousel

Use `KiCarouselItem` children and a meaningful `label`. `current`, `slidesPerView`, `slidesPerMove` and `goTo` use one-based positions. A change to the authored `current` prop silently moves the viewport. The carousel’s optional `carouselRef` exposes `next()`, `previous()` and `goTo(index)`. Each returns a promise. `onKiSlideChange` receives `{ index }` after a swipe, control action or method changes the leading slide.

```tsx
<KiCarousel label="Highlights" loop onKiSlideChange={({ index }) => trackSlide(index)}>
  <KiCarouselItem preview="Intro">Full introduction</KiCarouselItem>
  <KiCarouselItem preview="Details">Full details</KiCarouselItem>
  <KiCarouselItem preview="Next steps">Full next steps</KiCarouselItem>
</KiCarousel>
```

Supply the `ki-indicator` token group to show themed position dots. Numeric position feedback is available when the group is omitted or the sequence exceeds the visible indicator window. Use `preview` for decorative content. Slides expose the configured position name while visible and retain authored actions. All layouts page horizontally and take the current slide’s measured height. Place the carousel inside the host screen’s vertical scroll when slides can be taller than the screen. Autorotation respects the five-second floor, system reduced motion and active screen readers. Pause and Play are available when rotation is configured. Manual navigation announces the new position. The theme controls the navigation surface and card corners.

## Tree

Give every `KiTreeItem` a nonempty `itemKey` unique across the full tree. Use a persistent id or complete path. Keep it when rows move, collapse or lazily receive descendants. Each expansion, collapse or load detail supplies `{ item: { key } }`. Changes to an existing branch’s authored `expanded` value also report expansion or collapse when the branch changes state. Selection reports `{ selectedItems: [{ key }, …] }` in tree order. Use the same keys to reconcile those details with app state.

```tsx
<KiTree label="Files" onKiSelectionChange={({ selectedItems }) => updateSelection(selectedItems)}>
  <KiTreeItem itemKey="app" expanded>
    App
    <KiTreeItem key="index" itemKey="app/index">index.ts</KiTreeItem>
  </KiTreeItem>
  <KiTreeItem itemKey="test" expanded>
    Test
    <KiTreeItem key="index" itemKey="test/index">index.ts</KiTreeItem>
  </KiTreeItem>
</KiTree>
```

Use `selection="none"` for route-only rows, `single` for one selected row, and `multiple` for checked branches and their enabled descendants. The disclosure button handles touch and hardware activation. Screen readers can invoke the row’s separate expand, collapse and select actions. Each row exposes its level. An empty expanded lazy branch requests children once and shows the spinner. Include the `ki-spinner` token group for lazy branches. Provide children or clear `lazy` to complete the request. The theme controls indentation, row gap and selection color.

## Split actions and toggle tooltips

In an attached `KiButtonGroup`, pass a `KiIconButton` or `KiButton` as
`KiMenu.anchor`. The trigger inherits the group's size and the first button’s
variant. The trigger opens its own menu while the primary action keeps its
own callback. iOS exposes the trigger’s expanded state. Android names the
open action from the anchor and the close action from the menu’s close label.
Unavailable triggers keep their native host and clear the Android action. Add the `ki-menu` and
`ki-menu-item` token groups.

```tsx
<KiButtonGroup attached label="Saving">
  <KiButton onClick={save}>Save</KiButton>
  <KiMenu anchor={<KiIconButton label="More save options"><KiIcon name="ellipsis" /></KiIconButton>}
    onKiSelect={selectSaveOption}>
    <KiMenuItem value="copy">Save a copy</KiMenuItem>
  </KiMenu>
</KiButtonGroup>
```

Wrap a named icon toggle in `KiTooltip` and add the `ki-tooltip` token group.
A touch hold reveals the tooltip. Android hardware focus also reveals it.
Activating the toggle continues to change its checked state.
