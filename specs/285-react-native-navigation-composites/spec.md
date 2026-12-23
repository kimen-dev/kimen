# 285 · React Native navigation composites

## Behavior

Native breadcrumbs, mobile tabs, carousel pages and tree rows reuse the web contracts below. The host supplies routes and a tree-wide `itemKey` for every tree row. Use a persistent id or complete path. Keep it stable across selection, branch expansion, lazy loading and reordering. The `{ key }` in every tree detail is this `itemKey`.

## Gherkin

```gherkin
Feature: Native navigation composites
  Platform accessibility and window preferences keep navigation available on a phone.

  # S1
  Scenario: Dismissing overflow restores screen-reader focus
    Given the native breadcrumb overflow list is open
    When the screen reader invokes its escape action
    Then the list closes and screen-reader focus returns to the overflow button

  # S2
  Scenario: The bottom bar applies host safe-area changes
    Given a native mobile navigation bar with bottom and inline safe-area insets
    When the host changes the insets
    Then the bar updates its bottom and logical inline padding

  # S3
  Scenario: A screen reader suspends slide rotation
    Given a native carousel has started an automatic slide move
    When the screen reader becomes active
    Then the current slide stays in place and the navigation actions remain available

  # S4
  Scenario: A branch offers separate accessibility actions
    Given the native Files tree has a closed selectable src branch
    When the reader invokes its expand accessibility action
    Then its children become available and selection stays unchanged

  # S5
  Scenario: Copy a tree item label independently of activation
    Given a native tree item with a visible label and a separate Copy action
    When a person activates Copy
    Then the application receives the label without selecting the item
```

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S2, S3, S4, S5 | Native safe areas, motion preferences and accessibility actions supplement the web contracts. |
| Keyboard path | S1 | The device owns hardware traversal. The modal follows the platform dismissal adaptation. |
| Assistive-tech outcome | S1, S3, S4 | Screen-reader focus, rotation and row actions are native outcomes. |
| Form participation | | These composites do not contribute form values. |
| Theming | | The reused web matrices cover native token composition. |

## Derived from

- [096-ki-breadcrumb](../096-ki-breadcrumb/feature.feature)
- [119-ki-mobile-nav](../119-ki-mobile-nav/feature.feature)
- [123-ki-carousel](../123-ki-carousel/feature.feature)
- [122-ki-tree](../122-ki-tree/feature.feature)

Breadcrumb links follow `ki-breadcrumb` and its floating surface follows the menu palette. Mobile tabs derive the selected row treatment from `ki-sidebar-item`. Carousel controls derive from `ki-icon-button` and corners from `ki-card`. Tree rows derive from the tree tokens, with checkbox spacing from `ki-checkbox`.

## Native applicability

### ki-breadcrumb

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Logical destinations remain ordered and the last level is current. |
| S2 | Adapted | An OS modal exposes collapsed levels in authored order. |
| S3 | Applies | Re-rendering the hierarchy moves the current marker. |
| S4 | Adapted | Platform activation opens the modal and makes the collapsed destinations individually reachable. |
| S5 | Adapted | Android Back and Escape, iOS accessibility escape, and the close action dismiss. The opener receives screen-reader focus. Hardware focus belongs to the platform. |
| S6 | Adapted | A passive native name precedes the trail. The overflow button exposes its name and expanded state. |
| S7 | Adapted | The native theme supplies link ink. |
| S8 | Adapted | Native direction mirrors the trail and its separator glyph. |
| S9 | Adapted | Each press target is at least 44 dp. |
| S10 | Adapted | Increased contrast uses native tokens. The modal appears without animation. |
| S11 | Adapted | A native row exposes one destination via href and the provider router. |
| S12 | Adapted | Modal entry requests screen-reader focus on the first enabled overflow destination. Stock React Native owns keyboard focus for generic controls. |
| S13 | Adapted | An authored name remains available. The final row is announced as current text. |
| S14 | Adapted | Native routes use one link treatment. |
| S15 | Adapted | The overflow trigger uses the extra-small corner with a 44 dp native touch floor. |

### ki-breadcrumb-item

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Logical destinations remain ordered and the last level is current. |
| S2 | Not applicable | The parent composition owns this behavior. |
| S3 | Applies | Re-rendering the hierarchy moves the current marker. |
| S4 | Not applicable | The parent composition owns this behavior. |
| S5 | Not applicable | The parent composition owns this behavior. |
| S6 | Not applicable | The parent composition owns this behavior. |
| S7 | Adapted | The native theme supplies link ink. |
| S8 | Adapted | Native direction mirrors the trail and its separator glyph. |
| S9 | Adapted | Each press target is at least 44 dp. |
| S10 | Not applicable | The parent composition owns this behavior. |
| S11 | Adapted | A native row exposes one destination via href and the provider router. |
| S12 | Not applicable | The parent composition owns this behavior. |
| S13 | Adapted | An authored name remains available. The final row is announced as current text. |
| S14 | Adapted | Native routes use one link treatment. |
| S15 | Not applicable | The owning breadcrumb draws the overflow trigger and menu. |

### ki-mobile-nav

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Adapted | The host places the bar in native flow and every tab has a 48 dp target. |
| S2 | Adapted | The floating variant insets the bar in native flow. |
| S3 | Applies | The software keyboard temporarily hides the bar. |
| S4 | Adapted | Tab, D-pad and Full Keyboard Access traverse the tab targets. Activation asks the host to route. |
| S5 | Adapted | A passive name precedes the tabs. Tabs expose selected state and the full unread count. |
| S6 | Adapted | Native theme and contrast tokens style the selected tab without animation. |
| S7 | Adapted | Native direction mirrors target order with 48 dp minimum sizes. |
| S8 | Adapted | The onmars tab uses whole-row current styling and the bar uses native elevation. |
| S9 | Adapted | Press feedback uses whole-row paint. Native has no CSS pointer transition. |
| S10 | Adapted | Material 3 uses its selected icon treatment and rounded floating bar. |
| S11 | Adapted | Theme heights are minimums so scaled labels can grow. |
| S12 | Adapted | One tab dispatches its authored destination to the host. |
| S13 | Adapted | Each tab has one platform focus stop. |
| S14 | Adapted | The tab exposes its name and selected state. |
| S15 | Adapted | Native destinations share one token-backed style. |
| S16 | Adapted | Native destinations fit density above the 44 dp touch floor. |

### ki-mobile-nav-item

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Not applicable | The parent composition owns this behavior. |
| S2 | Not applicable | The parent composition owns this behavior. |
| S3 | Not applicable | The parent composition owns this behavior. |
| S4 | Adapted | Tab, D-pad and Full Keyboard Access traverse the tab targets. Activation asks the host to route. |
| S5 | Adapted | A passive name precedes the tabs. Tabs expose selected state and the full unread count. |
| S6 | Adapted | Native theme and contrast tokens style the selected tab without animation. |
| S7 | Adapted | Native direction mirrors target order with 48 dp minimum sizes. |
| S8 | Adapted | The onmars tab uses whole-row current styling and the bar uses native elevation. |
| S9 | Adapted | Press feedback uses whole-row paint. Native has no CSS pointer transition. |
| S10 | Adapted | Material 3 uses its selected icon treatment and rounded floating bar. |
| S11 | Adapted | Theme heights are minimums so scaled labels can grow. |
| S12 | Adapted | One tab dispatches its authored destination to the host. |
| S13 | Adapted | Each tab has one platform focus stop. |
| S14 | Adapted | The tab exposes its name and selected state. React Native names a custom caption from its exposed text. Supply accessibilityLabel to override the name or to name a custom component without spoken text. The localized destination name covers an omitted caption. |
| S15 | Adapted | Native destinations share one token-backed style. |
| S16 | Adapted | Native destinations fit density above the 44 dp touch floor. |

### ki-carousel

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Controls advance by the configured step. |
| S2 | Applies | Looping wraps at the ends. |
| S3 | Adapted | ScrollView snap offsets map to the leading position. |
| S4 | Adapted | A native controller ref supplies the same Promise-returning methods. |
| S5 | Adapted | Platform activation changes the page while keeping the control mounted. |
| S6 | Adapted | A native named slide and its content are available within the visible range. |
| S7 | Adapted | Native accessibility announcements report manual position changes. |
| S8 | Adapted | Focus on a native navigation control pauses rotation. |
| S9 | Applies | Pause preserves the current slide and offers Play. |
| S10 | Adapted | Trackpad hover temporarily pauses automatic rotation. |
| S11 | Adapted | The horizontal pager presents the active slides and controls. The host screen scrolls tall content. |
| S12 | Adapted | A preview is silent until its full slide is active. |
| S13 | Adapted | A native token group supplies the navigation surface. |
| S14 | Adapted | Increased contrast uses native outline and glyph tokens. |
| S15 | Applies | Reduced motion inhibits rotation and animated scrolling. |
| S16 | Adapted | Native horizontal scrolling honors RTL and the controls keep logical meaning. |
| S17 | Adapted | Controls provide 44 dp or larger tap targets. |
| S18 | Adapted | The indicator and buttons have separate visibility props. Swipe remains available. |
| S19 | Adapted | Offscreen pages hide their accessibility subtree. Device traversal follows the visible content. |
| S20 | Applies | Slide content retains its authored actions. |
| S21 | Applies | Rotation respects the five-second floor. |
| S22 | Applies | Rotation advances once when the floor elapses. |
| S23 | Applies | Rotation preserves a larger interval. |
| S24 | Not applicable | Agent-spec rendering belongs to the native GenUI lot. |
| S25 | Adapted | Removing the React prop restores the generated default. |
| S26 | Adapted | The pager keeps the measured width and sizes its height to the current slide. |
| S27 | Adapted | Each leading page keeps its measured size, with a trailing or preceding preview. |
| S28 | Adapted | The viewport takes the current slide’s measured height. The host screen scrolls to the end of tall slides. |
| S29 | Adapted | Native navigation and slides use the onmars control and card tokens. |
| S30 | Adapted | Native pointer hover uses the theme’s navigation surface, ink and boundary. |
| S31 | Adapted | The pressed state uses native theme paint. Only the glyph transforms, keeping the touch target fixed, and reduced motion removes that transform. |

### ki-carousel-item

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Not applicable | The parent composition owns this behavior. |
| S2 | Not applicable | The parent composition owns this behavior. |
| S3 | Not applicable | The parent composition owns this behavior. |
| S4 | Not applicable | The parent composition owns this behavior. |
| S5 | Not applicable | The parent composition owns this behavior. |
| S6 | Adapted | A native named slide and its content are available within the visible range. |
| S7 | Not applicable | The parent composition owns this behavior. |
| S8 | Not applicable | The parent composition owns this behavior. |
| S9 | Not applicable | The parent composition owns this behavior. |
| S10 | Not applicable | The parent composition owns this behavior. |
| S11 | Adapted | The horizontal pager presents the active slides and controls. The host screen scrolls tall content. |
| S12 | Adapted | A preview is silent until its full slide is active. |
| S13 | Not applicable | The parent composition owns this behavior. |
| S14 | Not applicable | The parent composition owns this behavior. |
| S15 | Not applicable | The parent composition owns this behavior. |
| S16 | Not applicable | The parent composition owns this behavior. |
| S17 | Not applicable | The parent composition owns this behavior. |
| S18 | Not applicable | The parent composition owns this behavior. |
| S19 | Adapted | Offscreen pages hide their accessibility subtree. Device traversal follows the visible content. |
| S20 | Applies | Slide content retains its authored actions. |
| S21 | Not applicable | The parent composition owns this behavior. |
| S22 | Not applicable | The parent composition owns this behavior. |
| S23 | Not applicable | The parent composition owns this behavior. |
| S24 | Not applicable | The parent composition owns this behavior. |
| S25 | Not applicable | The parent composition owns this behavior. |
| S26 | Adapted | The pager keeps the measured width and sizes its height to the current slide. |
| S27 | Adapted | Each leading page keeps its measured size, with a trailing or preceding preview. |
| S28 | Adapted | The viewport takes the current slide’s measured height. The host screen scrolls to the end of tall slides. |
| S29 | Adapted | Native navigation and slides use the onmars control and card tokens. |
| S30 | Not applicable | The parent composition owns this behavior. |
| S31 | Not applicable | The parent composition owns this behavior. |

### ki-tree

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Opening and closing a branch updates visible rows and reports the stable item key. |
| S2 | Applies | Single selection replaces the previous selection and reports the stable key. |
| S3 | Applies | Multiple selection cascades to enabled descendants and reports branch summaries. |
| S4 | Applies | Each lazy row requests children once by its stable key. |
| S5 | Applies | Loaded children or removing lazy clear the loading status. |
| S6 | Adapted | Native routing handles the link and leaves selection unchanged. |
| S7 | Adapted | Disabled rows are exposed to assistive technology and guard activation. |
| S8 | Adapted | Each enabled row is individually focusable in visible reading order. |
| S9 | Adapted | Platform traversal visits visible rows without selecting. |
| S10 | Adapted | Accessible expansion and collapse replace directional key bindings. Native direction governs indentation. |
| S11 | Not applicable | Web JavaScript typeahead and roving focus belong to the desktop interaction. |
| S12 | Adapted | The platform activates the focused row through the press path. |
| S13 | Adapted | A passive name precedes individually exposed rows with level and state. |
| S14 | Applies | Mixed check state is exposed through accessibilityState. |
| S15 | Adapted | Native tests inspect the exposed state and actions. Device checks cover actual speech. |
| S16 | Adapted | Selected row ink and fill use native theme tokens. |
| S17 | Adapted | Increased contrast uses native focus and selection tokens. |
| S18 | Applies | Disclosure updates immediately with reduced motion. |
| S19 | Adapted | Each interactive row is at least 44 dp high. |
| S20 | Applies | Activating the branch label twice returns the branch to closed without selecting the label. |
| S21 | Applies | A tree item can expose a separate Copy action without changing tree selection or disclosure. |
| S22 | Adapted | The native row gap applies only between visible rows. |
| S23 | Adapted | The native check mark uses the shared checkbox label spacing. |
| S24 | Adapted | The row supplies one native destination target. |
| S25 | Adapted | Platform traversal follows visible rows. Expand and collapse are distinct actions. |
| S26 | Adapted | The linked row exposes its authored name and its row state on the same target. |
| S27 | Adapted | Native destinations use one token-backed style. |
| S28 | Applies | Disabled rows block navigation. |
| S29 | Adapted | The native tree uses the theme card fill and corner with a high-contrast frame. |
| S30 | Not applicable | Pointer dragging is a desktop gesture. Native rows reorder through the accessibility actions of S32. |
| S31 | Not applicable | There is no pointer drag to cancel. |
| S32 | Adapted | Move up, move down, move out and move in accessibility actions replace the Alt and arrow keys, and the callback reports the move by item key. |
| S33 | Adapted | A row offers only the actions that change its position. |
| S34 | Adapted | The tree announces a requested move through the platform announcement queue. |
| S35 | Not applicable | There is no pointer drag to announce. |
| S36 | Adapted | Returning false from the callback refuses the move and announces its cancellation. |
| S37 | Applies | Without the reorderable setting, rows expose no move action. |
| S38 | Not applicable | Hardware arrow keys and focus traversal belong to the platform. |
| S39 | Applies | Pressing a row still selects it and reports no move. |
| S40 | Adapted | Move actions carry localized names. Key shortcuts belong to the platform. |
| S41 | Applies | A disabled row exposes no move action. |
| S42 | Not applicable | Without a pointer drag, no drop can land inside the moving row. The actions only enter the previous sibling. |
| S43 | Applies | The end content renders after the label. |
| S44 | Adapted | The end text becomes the row's accessibility hint, and its view is hidden from the row's name. |
| S45 | Not applicable | Web type-ahead belongs to the desktop interaction. |
| S46 | Applies | A row without end content has no hint. |
| S47 | Applies | The native box paints the checked, mixed and unchecked states of the checkbox. |

### ki-tree-item

| Web S-ID | Applicability | Native evidence or reason |
| --- | --- | --- |
| S1 | Applies | Opening and closing a branch updates visible rows and reports the stable item key. |
| S2 | Applies | Single selection replaces the previous selection and reports the stable key. |
| S3 | Applies | Multiple selection cascades to enabled descendants and reports branch summaries. |
| S4 | Applies | Each lazy row requests children once by its stable key. |
| S5 | Applies | Loaded children or removing lazy clear the loading status. |
| S6 | Adapted | Native routing handles the link and leaves selection unchanged. |
| S7 | Adapted | Disabled rows are exposed to assistive technology and guard activation. |
| S8 | Adapted | Each enabled row is individually focusable in visible reading order. |
| S9 | Adapted | Platform traversal visits visible rows without selecting. |
| S10 | Adapted | Accessible expansion and collapse replace directional key bindings. Native direction governs indentation. |
| S11 | Not applicable | Web JavaScript typeahead and roving focus belong to the desktop interaction. |
| S12 | Adapted | The platform activates the focused row through the press path. |
| S13 | Adapted | A passive name precedes individually exposed rows with level and state. |
| S14 | Applies | Mixed check state is exposed through accessibilityState. |
| S15 | Adapted | Native tests inspect the exposed state and actions. Device checks cover actual speech. |
| S16 | Adapted | Selected row ink and fill use native theme tokens. |
| S17 | Adapted | Increased contrast uses native focus and selection tokens. |
| S18 | Applies | Disclosure updates immediately with reduced motion. |
| S19 | Adapted | Each interactive row is at least 44 dp high. |
| S20 | Applies | Activating the branch label twice returns it to closed and keeps the label nonselectable. |
| S21 | Applies | An authored Copy action copies the visible label separately from activation. |
| S22 | Adapted | The native row gap applies only between visible rows. |
| S23 | Adapted | The native check mark uses the shared checkbox label spacing. |
| S24 | Adapted | The row supplies one native destination target. |
| S25 | Adapted | Platform traversal follows visible rows. Expand and collapse are distinct actions. |
| S26 | Adapted | The linked row exposes its authored name and its row state on the same target. |
| S27 | Adapted | Native destinations use one token-backed style. |
| S28 | Applies | Disabled rows block navigation. |
| S29 | Not applicable | The parent tree paints the frame. |
| S30 | Not applicable | Pointer dragging is a desktop gesture. Native rows reorder through the accessibility actions of S32. |
| S31 | Not applicable | There is no pointer drag to cancel. |
| S32 | Adapted | Move up, move down, move out and move in accessibility actions replace the Alt and arrow keys, and the callback reports the move by item key. |
| S33 | Adapted | A row offers only the actions that change its position. |
| S34 | Adapted | The tree announces a requested move through the platform announcement queue. |
| S35 | Not applicable | There is no pointer drag to announce. |
| S36 | Adapted | Returning false from the callback refuses the move and announces its cancellation. |
| S37 | Applies | Without the reorderable setting, rows expose no move action. |
| S38 | Not applicable | Hardware arrow keys and focus traversal belong to the platform. |
| S39 | Applies | Pressing a row still selects it and reports no move. |
| S40 | Adapted | Move actions carry localized names. Key shortcuts belong to the platform. |
| S41 | Applies | A disabled row exposes no move action. |
| S42 | Not applicable | Without a pointer drag, no drop can land inside the moving row. The actions only enter the previous sibling. |
| S43 | Applies | The end content renders after the label. |
| S44 | Adapted | The end text becomes the row's accessibility hint, and its view is hidden from the row's name. |
| S45 | Not applicable | Web type-ahead belongs to the desktop interaction. |
| S46 | Applies | A row without end content has no hint. |
| S47 | Applies | The native box paints the checked, mixed and unchecked states of the checkbox. |
