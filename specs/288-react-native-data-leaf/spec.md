# Native data and time views

## Derived from

The component contracts reuse the existing web features listed in the applicability matrices.
Formatting follows native text inheritance. Meter tracks derive from `ki-progress`.
Sparkline strokes and endpoints use chart series and data graphic tokens.
Timeline markers derive from `ki-icon`, with disclosure actions derived from `ki-button`.
Pagination and calendar actions derive from `ki-button` and use their component tokens.
The calendar frame derives from `ki-card` and the selected cell uses the selection surface.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S3 | Relative wording switches to the absolute date on foreground refresh where the platform supports it. Hermes displays a stable absolute date. |
| Keyboard path | S3 | Platform traversal is verified on device. |
| Assistive-tech outcome | S2 | |
| Form participation | | Data displays and navigation actions have no submitted values. |
| Theming | | The applicability matrices trace the reused web token scenarios. |

## Gherkin

```gherkin
Feature: Native data and time views
  Native data views preserve readable values and actionable events in the app.

  # S1
  Scenario: Synchronized relative time catches up when the app returns
    Given a synchronized relative time at 59 seconds with a 60-second threshold
    And the app has entered the background
    When the app returns after crossing the threshold
    Then the timestamp displays its absolute date

  # S2
  Scenario: An accessibility action activates a calendar event exactly once
    Given a calendar showing an event named Release review
    When the person activates Release review with assistive technology
    Then the app receives one activation with the event ID

  # S3
  Scenario: Platform traversal does not select a calendar day
    Given November 18 is the selected calendar day
    When the person moves platform focus to November 19
    Then November 18 remains selected
    And November 19 is separately available for activation
```

## Hermes formatting limits

React Native 0.88.1 pins Hermes `260318099.0.5`. On iOS, the number formatter accepts compact notation but displays the full grouped value, for example `59,320` in English (US). Both platform backends reject minimum or maximum fraction digits above 20. Android API 24–27 can ignore precision options in compact mode. Android API 24–28 can reject the percent measurement unit in unit style. The DOM-free number formatter detects ignored compact notation and fills the reported precision and percent-unit gaps with locale-aware output. [Apple number implementation](https://github.com/meta/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm#L2477-L2539) · [Android number implementation](https://github.com/meta/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/java/com/facebook/hermes/intl/NumberFormat.java#L316-L335) · [SDK limitations](https://raw.githubusercontent.com/meta/hermes/hermes-v260318099.0.5/doc/IntlAPIs.md)

For unit formatting, iOS Hermes delegates to Foundation without exposing its `providedUnit` option. Foundation can convert the quantity and unit before Kimen can compose the compact reading. When composition fails, the view keeps the original platform measurement. [Hermes Apple formatter](https://raw.githubusercontent.com/meta/hermes/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm#L2516-L2539) · [Foundation measurement unit options](https://developer.apple.com/documentation/foundation/measurementformatter/unitoptions-swift.property)

Stock Hermes has no `Intl.RelativeTimeFormat`. RelativeTime displays the localized absolute date from first render in either numeric mode, including with sync enabled. Recent Timeline timestamps also display the localized absolute date. When the constructor is missing, neither view subscribes to a relative refresh clock. RelativeTime exposes the absolute date as its accessible name. A formatter that rejects the call also triggers the absolute-date fallback. [Registered Hermes Intl constructors](https://raw.githubusercontent.com/meta/hermes/hermes-v260318099.0.5/lib/VM/JSLib/Intl.cpp#L1613-L1643)

The pinned Hermes release documents `Intl.getCanonicalLocales` for iOS and Android and uses platform-specific locale handling. The native calendar uses canonical tags when available and handles the reported deprecated alpha regions when canonicalization preserves or rejects them. [Hermes Intl support](https://raw.githubusercontent.com/meta/hermes/hermes-v260318099.0.5/doc/IntlAPIs.md) · [Apple canonicalization path](https://raw.githubusercontent.com/meta/hermes/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm)

## Device checklist

- On stock iOS Hermes with US measurement settings, display `59320` meters with compact notation and zero maximum fraction digits. Verify that the platform reading, such as `37 mi`, stays visible when Foundation converts the unit.
- On stock iOS and Android Hermes, verify that a day-old RelativeTime displays the same localized absolute date in `numeric="auto"` and `numeric="always"`. Start a synchronized timestamp at 59 seconds with a 60-second threshold and verify it stays absolute as the threshold passes. Check a static timestamp after a minute and a five-minute-old Timeline row. Both display the localized absolute date.

## Weekday lookup and web parity

Calendar shares the CLDR 49 week-start resolver with Elements and native Date Picker. In an engine without locale week data it uses the territory prefix of a subdivision by default. Exact subdivision validation applies with `registerLocaleSubdivisions()`, called at app startup.

## Native applicability

### ki-format-date

[Web contract](../093-ki-format/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Adapted | The locale comes from the explicit prop or the device locale. |
| S2 | Applies | An explicit locale and time zone format the timestamp. |
| S3 | Not applicable | This scenario covers another view in the web feature. |
| S4 | Not applicable | This scenario covers another view in the web feature. |
| S5 | Not applicable | This scenario covers another view in the web feature. |
| S6 | Not applicable | This scenario covers another view in the web feature. |
| S7 | Applies | An impossible day renders no text. |
| S8 | Adapted | Native text stays out of hardware traversal. |
| S9 | Adapted | The original value remains in the date prop. Native text has no machine-readable time element. |
| S10 | Not applicable | This scenario covers another view in the web feature. |
| S11 | Adapted | Nested native text inherits host typography and uses the theme direction. |

### ki-format-number

[Web contract](../093-ki-format/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | This scenario covers another view in the web feature. |
| S2 | Not applicable | This scenario covers another view in the web feature. |
| S3 | Adapted | Compact notation, wide fraction precision and the percent unit have locale-aware fallbacks. If iOS Hermes converts a measurement and compact composition fails, the original platform reading stays visible. |
| S4 | Not applicable | This scenario covers another view in the web feature. |
| S5 | Not applicable | This scenario covers another view in the web feature. |
| S6 | Not applicable | This scenario covers another view in the web feature. |
| S7 | Applies | A non-finite value renders no text. |
| S8 | Adapted | Native text stays out of hardware traversal. |
| S9 | Not applicable | This scenario covers another view in the web feature. |
| S10 | Not applicable | This scenario covers another view in the web feature. |
| S11 | Adapted | Nested native text inherits host typography and uses tabular figures. |

### ki-relative-time

[Web contract](../093-ki-format/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | This scenario covers another view in the web feature. |
| S2 | Not applicable | This scenario covers another view in the web feature. |
| S3 | Not applicable | This scenario covers another view in the web feature. |
| S4 | Adapted | The platform supplies automatic and numeric wording when supported. Hermes displays the absolute date in both modes. |
| S5 | Adapted | Foreground sync crosses the threshold when relative formatting is supported. Hermes displays the absolute date throughout. |
| S6 | Adapted | With sync off, the displayed wording stays fixed. Stock Hermes keeps the initial absolute date. |
| S7 | Applies | An impossible timestamp renders no text. |
| S8 | Adapted | Native text stays out of hardware traversal. |
| S9 | Not applicable | This scenario covers another view in the web feature. |
| S10 | Adapted | The spoken name exposes the absolute date with no live announcement. |
| S11 | Adapted | Nested native text inherits host typography and uses the theme direction. |

### ki-meter

[Web contract](../244-ki-meter/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | A bar and value show the measured level. |
| S2 | Applies | A bullet track shows three bands and a target. |
| S3 | Applies | A gauge shows the level, target and reading. |
| S4 | Adapted | Native exposes the named reading and status. Android reports exact localized bounds in the value text when its signed integer or float32 range loses precision. |
| S5 | Applies | The native track uses the same component token. |
| S6 | Adapted | The reading is available to screen readers without a hardware navigation stop. |
| S7 | Not applicable | The guarded catalog renderer is a later lot. |
| S8 | Applies | A bare native bar keeps its round track and hairline edge. |
| S9 | Adapted | The native track follows the radius, edge width, size and fill tokens. The fill is clipped by the track, so its ends follow the track radius. |

### ki-sparkline

[Web contract](../181-ki-sparkline/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The line and endpoint render as native SVG. |
| S2 | Applies | A new series recomputes the path. |
| S3 | Adapted | The labeled image exposes its summary in screen-reader order without a hardware navigation stop. |
| S4 | Applies | Fewer than two finite values render no graphic. |
| S5 | Applies | An omitted width follows the measured chart slot. |
| S6 | Applies | The neutral ink follows the scheme. |
| S7 | Applies | The bar form draws one native rectangle per value in reading order and no line. |
| S8 | Applies | Negative values hang below one shared baseline. |
| S9 | Adapted | The labeled image exposes the same name and description in one spoken summary without a hardware navigation stop. |
| S10 | Applies | The bar radius and gap tokens set native corners and spacing. |

### ki-timeline

[Web contract](../114-ki-timeline/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Declared rows use the shared default chronology across arrays and transparent fragments. Ties are stable and undated rows follow. |
| S2 | Applies | `order` switches the displayed chronology while the same row retains its disclosure. |
| S3 | Not applicable | The event row owns timestamp presentation. |
| S4 | Not applicable | This scenario covers another view in the web feature. |
| S5 | Not applicable | This scenario covers another view in the web feature. |
| S6 | Adapted | The named list keeps row text independently readable in native screen-reader order. |
| S7 | Applies | Rows registered before the first timeline commit stay silent, including pending summaries and subsequent rerenders. New instances enter the shared 200 ms web window. The batch reads each surviving row's visible committed text, collapses whitespace and discards empty summaries. Native checks descendants of displayed boxless views and skips hidden Activity content and authored views and paragraphs fully clipped at their pre-transform layout size. Rich summaries render native blocks. Place Suspense around a paragraph so Fabric can distinguish the branches. Direct thenables, thenables in arrays and fragments, and nested boundaries contribute the fallback when it is visible at flush or the resolved summary if it arrived within the window. Put Suspense around the row to announce the resolved content when it mounts. The batch marks delivered instances once. Later edits and reveals stay silent. React owns disclosure and slot state. Declared rows with no explicit key use their timestamp, summary and disclosure label as identity. Explicit React keys distinguish otherwise identical rows and preserve identity when their identifying content changes. |
| S8 | Not applicable | This scenario covers another view in the web feature. |
| S9 | Not applicable | This scenario covers another view in the web feature. |
| S10 | Not applicable | This scenario covers another view in the web feature. |
| S11 | Not applicable | This scenario covers another view in the web feature. |
| S12 | Not applicable | This scenario covers another view in the web feature. |
| S13 | Not applicable | This scenario covers another view in the web feature. |
| S14 | Not applicable | This scenario covers another view in the web feature. |
| S15 | Adapted | The shared native announcement delivers the committed summary from the dialog surface. |

### ki-timeline-item

[Web contract](../114-ki-timeline/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | This scenario covers another view in the web feature. |
| S2 | Not applicable | This scenario covers another view in the web feature. |
| S3 | Adapted | Recent timestamps use the platform relative formatter when available. Older timestamps and the Hermes fallback are absolute, and invalid dates have no label. React Native Text has no machine-readable time element. |
| S4 | Applies | A populated start slot replaces the decorative icon. Native wraps text fragments in Text. |
| S5 | Adapted | The platform activates the focused details action. Android also registers explicit Expand and Collapse actions. Hardware traversal is verified on device. An empty conditional details array has no action. |
| S6 | Applies | The failure stays readable and the marker is decorative. |
| S7 | Not applicable | This scenario covers another view in the web feature. |
| S8 | Applies | Theme tokens style marker, connector and timestamp. |
| S9 | Adapted | Native uses increased contrast and a physical border for the marker and connector. Registration gives the initial order. Measured row positions in the shared vertical stack determine the visual last row once layout is available. |
| S10 | Applies | Details appear immediately. Text fragments are normalized into native Text. |
| S11 | Applies | Markers are at logical start. |
| S12 | Applies | The details action itself meets the 44 dp target. |
| S13 | Applies | Toned events use a visible token-backed dot. |
| S14 | Applies | Activating the details label twice closes the details and leaves the label nonselectable. |
| S15 | Not applicable | The timeline owns batch announcements. |

### ki-pagination

[Web contract](../100-ki-pagination/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | The ordered window comes from the shared model. |
| S2 | Applies | The app receives a request and controls the current page. |
| S3 | Applies | The measured view switches to the compact controls below the breakpoint. |
| S4 | Applies | Boundary controls stay visible and disabled. |
| S5 | Adapted | Allowed relative destinations go to the app router and absolute HTTP(S) links go to Linking. |
| S6 | Adapted | The app owns result focus. Android Tab and D-pad, iOS Full Keyboard Access and screen-reader swipe follow platform order. |
| S7 | Adapted | The platform exposes the navigation label and its current page. Gaps are decorative. |
| S8 | Adapted | The updated count is announced and the completed action becomes unavailable. Focus retention follows the platform. |
| S9 | Applies | The current-page action takes its background from the pagination token. |
| S10 | Applies | Every page action target is at least 44 dp. |
| S11 | Not applicable | Native guarded rendering is a later lot. S2 proves the public callback. |
| S12 | Not applicable | Native guarded rendering is a later lot. Direct destinations use the shared URL policy. |
| S13 | Applies | Directional glyphs mirror without reversing page semantics. |
| S14 | Adapted | Arrows and page actions share resting and pressed treatment. |
| S15 | Applies | The directional control centers the medium chevron in either layout. |
| S16 | Applies | Rendered authored controls replace generated controls. |
| S17 | Adapted | Authored actions follow platform traversal in reading order. |
| S18 | Applies | Authored controls own their names and selection state. |
| S19 | Adapted | Authored native Kimen controls inherit the pagination theme treatment. A current link uses the current-page fill and ink. |
| S20 | Not applicable | Native rendering requires JavaScript. |
| S21 | Adapted | Fragments contribute each of their children independently. A supplied child stays present until removed or hidden with `usePaginationSlotPresence(false)`. Generated controls return when no child remains present. The web uses its DOM slot contract. |
| S22 | Adapted | Native arrows and numbers use common quaternary control paint. |
| S23 | Applies | The count uses the singular wording for one result in both languages. |

### ki-calendar

[Web contract](../234-ki-calendar/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Applies | Period navigation reports the new exclusive interval after rendering. |
| S2 | Adapted | One accepted locale supplies both date formatting and the week start. Rejected tags use the device default for both. An explicit weekday override takes precedence. Exact subdivision validation applies with `registerLocaleSubdivisions()`. The default fallback uses the territory prefix on devices without locale week data. Android Tab and D-pad, iOS Full Keyboard Access and screen-reader swipe traverse individual cells. Activation selects the date. |
| S3 | Applies | The event button name includes localized timing. |
| S4 | Adapted | Overflow opens inline and its events remain actionable. Android registers explicit Expand and Collapse actions. |
| S5 | Applies | Today is identified as the current date and underlined in the calendar’s today ink or, when selected, the selected ink. The underline remains separate from the focus strokes and keeps at least 3:1 contrast through focus and press. The calendar tint and date picker’s filled selection tokens distinguish today and selection. The selected ink and fill stay paired under the pressed state layer. Event and overflow controls use their own ink. A surface gap separates the date picker’s offset focus ring from the selected fill. The focus indicator keeps at least 3:1 contrast against the surface and against resting or pressed selection. Where one stroke cannot serve both surfaces, the offset outer stroke meets the gap and a contrasting inner stroke meets the fill. Pressed category marks also keep at least 3:1. |
| S6 | Applies | Selecting Day narrows the visible interval. A newly supplied host view takes precedence over local navigation. |
| S7 | Applies | The shared date model honors exclusive ends across a midnight offset change. |
| S8 | Applies | Continuations include their timing and calendar name. |
| S9 | Adapted | Event actions and inline overflow are traversed in reading order. An explicit disclosure action closes the overflow. |
| S10 | Applies | A month cell uses one ellipsized time-and-title line, or the title alone below 192 dp a column. Its action names the time, full title, calendar and localized date. |
| S11 | Not applicable | Native registers subdivision data locally and has no browser module downloads. |
| S12 | Not applicable | Native registers subdivision data locally and has no browser module downloads. |
| S13 | Not applicable | Native registers subdivision data locally and has no asynchronous browser redraw during a press. |
| S14 | Not applicable | This scenario covers server-rendered HTML and browser enhancement. |
| S15 | Adapted | Narrow native month columns show dots and the overflow count. Full action names are available and overflow opens inline. |
| S16 | Applies | The week title names the range of its days. |
| S17 | Not applicable | The native week keeps a minimum day width and scrolls sideways. |
| S18 | Not applicable | The native title takes its own line, so a long title never pushes the arrows apart. |

### ki-calendar-event

[Web contract](../234-ki-calendar/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | The calendar owns interval navigation. |
| S2 | Not applicable | The calendar owns day traversal. |
| S3 | Applies | Declared events produce named actions through the calendar. |
| S4 | Adapted | Declared events are also available through inline overflow. |
| S5 | Not applicable | The calendar owns today styling. |
| S6 | Not applicable | The calendar owns the view selector. |
| S7 | Applies | Declared events use the shared exclusive-end calculation. |
| S8 | Applies | Declared events expose local continuation timing and calendar names. |
| S9 | Adapted | Declared events follow platform traversal in the calendar's inline overflow. |
| S10 | Applies | The calendar renders authored events as compact month labels with the full localized spoken name. |
| S11 | Not applicable | Native registers subdivision data locally and has no browser module downloads. |
| S12 | Not applicable | Native registers subdivision data locally and has no browser module downloads. |
| S13 | Not applicable | Native registers subdivision data locally and has no asynchronous browser redraw during a press. |
| S14 | Not applicable | This scenario covers server-rendered HTML and browser enhancement. |
| S15 | Applies | The calendar represents visible event declarations by their marks in narrow month columns. |
| S16 | Not applicable | The calendar owns the period title. |
| S17 | Not applicable | The native week keeps a minimum day width and scrolls sideways. |
| S18 | Not applicable | The calendar owns the period controls. |


### ki-pagination landmarks

[Web contract added by F1](../290-component-landmarks/feature.feature)

| Web S-ID | Native applicability | Outcome or reason |
| --- | --- | --- |
| S1 | Not applicable | Native data views have no document banner, main region or content information landmarks. |
| S2 | Adapted | Each native Pagination navigation group exposes its supplied label or the contract default. |
