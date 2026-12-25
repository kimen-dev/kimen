# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Release entries
are generated through [the release pull request](./docs/releasing.md).

## [Unreleased]

### Fixed

- **tokens, elements, adapter-mcp-apps:** published token descriptions, agent docs and type declarations no longer cite issue numbers, design documents or approvals of this repository ([#931](https://github.com/kimen-dev/kimen/pull/931))

## [0.17.0] - 2026-12-24

### Added

- **elements:** `ki-time-slot-picker` exposes `validity` and `validationMessage` ([#928](https://github.com/kimen-dev/kimen/pull/928))

### Changed

- **tokens, elements, react-native:** a selected `ki-icon-button` toggle is round and an unselected one is a rounded square, as in `ki-button`. The two shapes were the other way round ([#928](https://github.com/kimen-dev/kimen/pull/928))

### Fixed

- **elements, react-native:** `ki-pagination` counts a single result in the singular ([#928](https://github.com/kimen-dev/kimen/pull/928))
- **elements, react-native:** the label of a disabled `ki-number-input`, `ki-slider`, `ki-rating` or `ki-color-picker` dims with the control ([#928](https://github.com/kimen-dev/kimen/pull/928))
- **elements:** the period arrows of `ki-calendar` stay side by side when its controls wrap ([#928](https://github.com/kimen-dev/kimen/pull/928))
- **elements:** the retry action of `ki-tool-call` has an outline in Material 3 ([#928](https://github.com/kimen-dev/kimen/pull/928))

## [0.16.0] - 2026-12-23

### Added

- **elements:** `ki-video` says when it cannot load or play, with a localizable `error-label` and a `status` part ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-slider`, `ki-rating`, `ki-color-picker`, `ki-list` and `ki-file-upload` gain `validity`, `validationMessage`, `willValidate`, `checkValidity()` and `reportValidity()`. `ki-combobox`, `ki-number-input` and `ki-date-picker` gain `validity`, `validationMessage` and `willValidate` ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-time-input` reads shorthand times such as `9`, `930`, `21.15` or `9 pm`. Without a day period the hour is read on the 24-hour clock ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-data-table` accepts numeric row ids, which selection, events and actions report as text ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `value` and `delta` of `ki-stat` accept a number or a string, and text that is not one number (`12,5`, `n/a`) shows as written ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **tokens, elements:** `--ki-prompt-input-disabled-slot-opacity` dims the tools slotted in a disabled `ki-prompt-input` ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** the locale packs gain `selectionCountLabelOne`, `resultsLabelOne`, `countLabelOne` and `showInternalLabelOne`, so a count of one reads in the singular in English and Spanish. A pack without them keeps the English singular ([#925](https://github.com/kimen-dev/kimen/pull/925))

### Changed

- **elements:** `ki-select` commits the highlighted option when Tab or Shift+Tab leaves the open list. Before, the highlight was discarded ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** deleting the text of a single `ki-combobox` and leaving the field, or pressing Enter, empties it instead of restoring the last choice ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** searches in `ki-combobox`, `ki-menu`, `ki-conversation-list`, `ki-transcript` and the mentions of `ki-prompt-input` ignore accents. `ki-combobox` still offers a free entry that differs only by an accent ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-data-table` search ignores case and accents and matches the text as displayed ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-tool-call` writes a rounded duration in the page's language: `locale` no longer defaults to `en` ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-file-card`, `ki-terminal` and `ki-rating` write decimals in the page's language on the web, and the native `ki-rating` follows the device's ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-menu-item` prints its shortcut with the platform's keys, such as `⌘` or `Ctrl` ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-pagination` removes the load-more button once every result is shown and moves its focus to the count ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** open modal dialogs, drawers, lightboxes and command palettes lock the page scroll ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-calendar` heads the week view with its range. On the web it lists the days one under another in narrow containers ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **tokens, elements, react-native:** a partial `ki-checkbox` takes the fill and mark of a checked one, and the selection marks of `ki-list` and `ki-tree` follow `ki-checkbox` and `ki-radio`, as those of `ki-table` and `ki-data-table` do on the web ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **tokens, elements:** the elevated `ki-card` stands out from the page, `ki-avatar-group` overlaps by 2 px instead of 8 px at `xxs` and `xs`, and `ki-meter` gauge readings stand on the page without a plate ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **tokens, elements, react-native:** disabled `ki-combobox`, `ki-date-picker`, `ki-file-upload` and `ki-code-input` take the treatment of `ki-input`, field labels share its label ink, and the label of a disabled `ki-radio` reads apart from an enabled one ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **tokens, elements:** in Material 3 the `ki-sources` summary is a small button with a chevron instead of the native disclosure ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** in Spanish, the clear actions of `ki-data-table` and `ki-filter-bar` read "Quitar selección" and "Quitar filtros" ([#925](https://github.com/kimen-dev/kimen/pull/925))

### Fixed

- **elements:** a vetoed `ki-close` holds over repeated Escape presses and back gestures in `ki-dialog` and `ki-drawer`, and reports `escape` ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** a non-modal `ki-drawer` returns focus to its opener when it closes with focus inside ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** a `ki-checkbox` with its own `name` inside a `ki-checkbox-group` without one submits it ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-writing-assistant` keeps its pending suggestion when it moves in the document ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** the delete dialog of `ki-conversation-list` shows the title and no internal identifier ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-progress` circular, `ki-context-meter` and the spinners of `ki-button` and `ki-icon-button` paint the arc they stand for at every size ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-chart` keeps date labels inside the plot, fits funnel and sankey drawings in narrow cards and never names a donut or funnel part 100 % or 0 % unless it is ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-app-shell` fits the window with enlarged text and aside content, and its mobile drawer shows a collapsed sidebar expanded ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-stepper` wraps long titles when stacked, `ki-badge` truncates a label longer than its container, `ki-menu` keeps a gap from the window edge and a `ki-link` underlined on hover no longer grows its line ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** the counter of `ki-mobile-nav-item` no longer covers the icon, and `ki-copy-button` paints `variant="outline"` as the outline button ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements:** `ki-combobox` and `ki-date-picker` errors carry the error symbol of the other fields, the neutral `ki-toast` has an information glyph and a failed `ki-workflow-node` has an icon ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **elements, react-native:** `ki-time-slot-picker` writes its summary range in the time format of its buttons ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **tokens, elements:** in Material 3 a disabled `ki-tab` no longer looks hovered, and `ki-board`, `ki-diagram`, `ki-test-results` and `ki-transcript` recover the space between their parts ([#925](https://github.com/kimen-dev/kimen/pull/925))
- **animation:** `ki-scene-analogy`, `ki-scene-ladder` and `ki-scene-code-morph` no longer shrink long text below a legible size: it truncates or takes a wider line, and the scene description keeps the complete text ([#925](https://github.com/kimen-dev/kimen/pull/925))

## [0.15.0] - 2026-12-21

### Added

- **tokens, elements:** the prompt input's Send and Stop buttons take their own tokens (`--ki-prompt-input-send-*`, `--ki-prompt-input-stop-*`, `--ki-prompt-input-action-radius`), which default to the primary neutral button, and paint a disabled state of their own ([#915](https://github.com/kimen-dev/kimen/pull/915))
- **tokens, elements:** `--ki-list-border-color` sets a list's edge apart from the card's ([#915](https://github.com/kimen-dev/kimen/pull/915))

### Changed

- **tokens, elements, react-native:** Material 3 empty states are transparent with a 24 px inset, as in onmars ([#913](https://github.com/kimen-dev/kimen/pull/913))
- **tokens, elements, react-native:** in increased contrast, cards, lists, tables, stats, sources and tool calls draw stronger edges. The same tokens strengthen the onmars workflow canvas and nodes and the Material 3 diagram border ([#915](https://github.com/kimen-dev/kimen/pull/915))
- **elements, react-native:** a disabled FAB menu paints like the other disabled controls. In onmars light its ground goes from `#1d1a16` to `#ebe7e1` and its ink from white to `#cbc7bf` ([#914](https://github.com/kimen-dev/kimen/pull/914))
- **elements, react-native:** chart bars reserve room for localized tick labels at large text sizes ([#915](https://github.com/kimen-dev/kimen/pull/915))
- **react-native:** a theme set up with a manual provider also needs the `ki-counter` group for counted navigation items, `ki-spinner` for lazy tree branches and the groups the notification centre composes. The generated GenUI registry already includes them ([#914](https://github.com/kimen-dev/kimen/pull/914))
- **react-native:** the time-slot picker and the wizard are built from the real select, segmented control, stepper and button. The time-slot picker grows from 5.3 kB to 22.7 kB gzip; its startup stays at 10.1 kB because the composed controls load deferred ([#913](https://github.com/kimen-dev/kimen/pull/913))
- **react-native:** the progress fill reaches at least 5.26:1 against its track in every theme, scheme and contrast ([#913](https://github.com/kimen-dev/kimen/pull/913))

### Fixed

- **react-native:** toasts are placed against the window and take the safe-area width up to 360 dp, instead of collapsing to about 112 dp ([#913](https://github.com/kimen-dev/kimen/pull/913))
- **react-native:** a read-only rating no longer submits its value, also when it turns read-only inside a form ([#913](https://github.com/kimen-dev/kimen/pull/913))
- **react-native:** the number input no longer throws on iOS, where Hermes lacks `Intl.NumberFormat#formatToParts` ([#913](https://github.com/kimen-dev/kimen/pull/913))
- **react-native:** every finding of the on-device design review is closed. By family:
  - forms: select tint and Material 3 indicator, search panel elevation and large text, disabled sliders, date picker and time input under a disabled fieldset, input affixes at 200 % text, one error glyph and count row for every field ([#913](https://github.com/kimen-dev/kimen/pull/913))
  - actions, media and navigation: attached button groups keep their face height, secondary and tertiary buttons and the FAB get increased-contrast edges, avatars scale at 200 % text without overlapping, tab indicator, stepper connectors, tree loading and disabled states ([#914](https://github.com/kimen-dev/kimen/pull/914))
  - overlays: menu focus ring and keyboard-aware height, popover arrow, dialog actions, Material 3 checked menu rows ([#914](https://github.com/kimen-dev/kimen/pull/914))
  - data, charts and AI: calendar column alignment, table frame and selected rows, the filter bar's search field, a prompt input that wraps at the editor width, confirmation and plan built from the real warning and stepper ([#915](https://github.com/kimen-dev/kimen/pull/915))
- the native component gallery opens in Expo Go for SDK 58 again ([#909](https://github.com/kimen-dev/kimen/pull/909))

### Known issues

- **react-native:** a mention in the prompt composer is underlined, not outlined as in the design: native inline text has no range geometry to draw the outline yet.

## [0.14.0] - 2026-12-19

### Added

- **tokens, elements, react-native:** `ki-chart` takes `compact`, a shorter plot with filled rankings and the data action at the end; `--ki-chart-ranked-fill-radius` rounds the ranked fill ([#904](https://github.com/kimen-dev/kimen/pull/904))
- **elements, react-native:** `ki-filter-bar` takes `quick`, which shows the filter choices as chips, and an `actions` slot at the end of the bar ([#904](https://github.com/kimen-dev/kimen/pull/904))
- **elements:** `ki-artifact` takes a `subtitle` and the `before-download` and `after-download` slots, and `ki-conversation-list` exposes the `open` and `title` parts ([#904](https://github.com/kimen-dev/kimen/pull/904))
- **catalog, emitter:** the page blocks gain optional keys: `custom-error` in Settings, `headingLevel` in States, one to three plans in Pricing, typed, sortable and paged columns in Dashboard, cited segments in Report, quick filters, badge tones and an overflow menu in ListDetail, switches and closed object schemas in CreateRecord, and an artifact with versions in AgentWorkspace ([#904](https://github.com/kimen-dev/kimen/pull/904))
- **docs:** every page block has its own page, with a live preview, its JSON spec, the host contract and accessibility notes ([#900](https://github.com/kimen-dev/kimen/pull/900))

### Changed

- **tokens:** the fifth chart series, `--ki-color-chart-5`, darkens in light from `#b98717` to `#b48217`, which reaches 3:1 against the card ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **tokens, elements:** text typed in a small field grows from 12 to 13 px (`--ki-input-sm-font-size`). Touch devices keep the 16 px minimum ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **tokens, elements:** `ki-file-upload` rows are transparent in onmars ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **elements:** bar lists in Material 3 use the first series colour instead of the neutral one ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **elements:** the `ki-meter` gauge grows up to 200 px, so a four-digit reading stays on one line above the arc ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **catalog:** the ten page blocks follow the current design system in layout, typography and actions ([#904](https://github.com/kimen-dev/kimen/pull/904))

### Fixed

- **elements:** a property set on a `ki-*` element before its definition loads is no longer lost, such as `nodes`, `data` or `items` ([#903](https://github.com/kimen-dev/kimen/pull/903))
- **catalog:** a host update to a page block keeps unsent drafts, the caret and the focused control. A value the host sends still wins ([#900](https://github.com/kimen-dev/kimen/pull/900))
- **elements:** `ki-dialog` opens again when it is asked to right after it closes ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **elements:** `ki-button-group` fits narrow pages: spaced groups wrap and a joined row scrolls to the focused action ([#899](https://github.com/kimen-dev/kimen/pull/899))
- **elements:** the expanded `ki-top-nav` fits two lines of text at 320 px, and `ki-tabs` fits inline icons at every size ([#902](https://github.com/kimen-dev/kimen/pull/902))
- **elements:** compact density reaches the search row of `ki-command-palette`, `ki-breadcrumb`, `ki-context-meter`, `ki-conversation-list`, the close button of `ki-drawer` and the trigger of `ki-top-nav` ([#899](https://github.com/kimen-dev/kimen/pull/899))
- **elements:** on touch, the filter of `ki-menu` uses 16 px text and `ki-tree-item` enlarges its separate targets ([#899](https://github.com/kimen-dev/kimen/pull/899))
- **elements, react-native:** `ki-time-slot-picker` tells repeated local times apart by their offset and says when a day is fully booked ([#899](https://github.com/kimen-dev/kimen/pull/899))
- **elements:** `ki-form` announces its error summary once, and a readonly `ki-input` with a mismatched value no longer throws ([#899](https://github.com/kimen-dev/kimen/pull/899))
- **elements:** `ki-chart` keeps table numbers on one line, writes scatter sizes with a plain number format and announces no keyboard instructions on an empty plot ([#899](https://github.com/kimen-dev/kimen/pull/899), [#900](https://github.com/kimen-dev/kimen/pull/900))
- **elements:** disabled `ki-list-item` rows and unavailable `ki-carousel` arrows look disabled, and `ki-citation` and `ki-audio` show their focus glow ([#899](https://github.com/kimen-dev/kimen/pull/899))
- **elements:** `ki-empty-state` applies a changed `heading-level`, and `ki-progress` and `ki-indicator` ignore amounts that are not whole numbers ([#899](https://github.com/kimen-dev/kimen/pull/899))

## [0.13.0] - 2026-12-12

### Added

- **elements:** the lazy loader also imports the glyphs the page names (`ki-icon name`, `icon-name`), so a server-rendered page needs no per-glyph import; an icon whose glyph registers after it rendered draws it then ([#866](https://github.com/kimen-dev/kimen/issues/866))
- **elements, react-native:** Select groups its options under headings with `ki-option-group`, takes a separator and a `footer` slot, and `ki-option` gains an `end` slot for a status word that is described, not named ([#875](https://github.com/kimen-dev/kimen/issues/875))
- **elements, react-native:** Prompt input takes a `top` slot above the field, and `busy-layout="bar"` swaps the field for a waiting bar with Stop while a response is on its way; focus moves to Stop and back ([#876](https://github.com/kimen-dev/kimen/issues/876))
- **elements, react-native:** a `reorderable` tree moves items by pointer and keyboard and asks the app with a cancelable `ki-move`; tree items take an `end` slot ([#877](https://github.com/kimen-dev/kimen/issues/877))
- **elements:** Kbd's visible key names follow the page language (`Mayús` in Spanish) and `combined` draws a combination in one keycap ([#878](https://github.com/kimen-dev/kimen/issues/878))
- **tokens, elements, react-native:** `--ki-message-event-align` places a message's event line at the start, centre or end ([#879](https://github.com/kimen-dev/kimen/issues/879))
- **tokens, elements, react-native:** meter tokens for the track's radius and edge and the indicator's radius draw flat bars, and Sparkline draws bars with `type="bar"` ([#880](https://github.com/kimen-dev/kimen/issues/880))
- **docs:** an end-to-end testing guide for WebDriver and Playwright ([#881](https://github.com/kimen-dev/kimen/issues/881))
- 0.13 — select groups, prompt busy bar, tree reordering, kbd labels, message event alignment, flat bars, icons on demand, e2e guide ([#882](https://github.com/kimen-dev/kimen/pull/882))

## [0.12.0] - 2026-12-12

### Added

- **elements, react-native:** the text components write on their own (close, copy, collapse buttons, region names, validation messages) follows the page's language: `setLocale('es')` once, or the nearest `lang`, picks a locale pack; `@kimen/elements/locales/es` and `@kimen/react-native/locales/es` ship Spanish, English stays the default, and a `*-label` attribute still overrides one instance ([#863](https://github.com/kimen-dev/kimen/issues/863))
- **elements, react-native:** `label-hidden` on Select, Textarea, Combobox, Number input, Date picker and Time input, as on Input: the label leaves the screen and keeps naming the field ([#867](https://github.com/kimen-dev/kimen/issues/867))
- **elements:** the chosen menu item fires its own bubbling `ki-activate` on pointer and keyboard activation, before the menu's `ki-select`, so htmx, Alpine or Stimulus can bind each item ([#868](https://github.com/kimen-dev/kimen/issues/868))
- **tokens, elements:** `--ki-app-shell-aside-padding` and `--ki-app-shell-aside-size` set the app shell's aside region, defaulting to today's values ([#869](https://github.com/kimen-dev/kimen/issues/869))
- 0.12 — built-in text in other languages, label-hidden on every field, ki-activate on menu items, app shell aside ([#874](https://github.com/kimen-dev/kimen/pull/874))

### Changed

- **elements:** the app shell opens its aside region while it holds `slot="aside"` content, also in server-rendered output; the `aside` attribute still opens it when empty ([#869](https://github.com/kimen-dev/kimen/issues/869))

## [0.11.1] - 2026-12-11

### Changed

- **elements:** the lazy loader fetches a component's internal dependencies together with it and defines the tags of each scan at once, so a server-rendered page settles in one step instead of one layout change per module ([#865](https://github.com/kimen-dev/kimen/issues/865))

### Fixed

- **tokens:** before registration, the page contract hides the content of components that start closed (menu items, select and combobox options, closed dialogs, drawers, popovers and disclosures), so it no longer shows and then vanishes ([#864](https://github.com/kimen-dev/kimen/issues/864))
- **elements:** fields keep their label, help text and value start-aligned inside a centred container such as the dialog body ([#870](https://github.com/kimen-dev/kimen/issues/870))
- **tokens:** `check-theme --contrast` on a partial override says it checks a complete theme and how to check an override instead ([#872](https://github.com/kimen-dev/kimen/issues/872))
- **docs:** a guide for server-rendered pages (Django, Rails, Laravel, htmx) and the folders to serve when Kimen is served as static files ([#865](https://github.com/kimen-dev/kimen/issues/865), [#871](https://github.com/kimen-dev/kimen/issues/871))
- 0.11.1 — no flash on server-rendered pages, fields in dialogs, check-theme guidance ([#873](https://github.com/kimen-dev/kimen/pull/873))

## [0.11.0] - 2026-12-09

### Added

- **tokens, elements:** `--ki-top-nav-divider-width` and `--ki-top-nav-sticky-divider-width` set the divider under the top nav at rest and when sticky; Material 3 hides it at rest ([#841](https://github.com/kimen-dev/kimen/issues/841))
- **elements:** `llms.txt` and the agent index open with the Elements version and component count they describe ([#843](https://github.com/kimen-dev/kimen/issues/843))
- **docs:** the Angular guide recommends `@kimen/angular`, explains what `CUSTOM_ELEMENTS_SCHEMA` stops checking and how the angular-eslint template rules treat `ki-*` elements; the install guide covers pnpm 11's one-day release age; the agent plugin checks that its skill matches the installed packages ([#842](https://github.com/kimen-dev/kimen/issues/842), [#844](https://github.com/kimen-dev/kimen/issues/844), [#846](https://github.com/kimen-dev/kimen/issues/846), [#848](https://github.com/kimen-dev/kimen/issues/848))

### Changed

- **elements, react-native:** Textarea writes its own messages in English on every page and device: Spanish pages no longer get Spanish text by default. Set `maxlength-error-text` (with `{max}`) or `error-text` to word them in the page's language. Without `error-text`, a missing or short answer shows the browser's own message where it has one ([#822](https://github.com/kimen-dev/kimen/issues/822))
- **tokens, elements, react-native:** In dark, the off switch thumb takes `text-low-em` and reaches 3:1 against its track at rest and on hover; light is unchanged ([#838](https://github.com/kimen-dev/kimen/issues/838))
- **angular:** the wrappers compile to `__decorate`, so an app's build drops the wrappers it does not import: an app with three wrappers went from 1.92 MB to 323 kB of `main.js` ([#850](https://github.com/kimen-dev/kimen/issues/850))
- **all packages:** no package publishes source maps; `@kimen/elements` packs to 2.33 MB instead of 3.69 MB ([#827](https://github.com/kimen-dev/kimen/issues/827))
- **elements:** the diagram's scrolling drawing draws the single inner focus ring the other scroll areas use ([#823](https://github.com/kimen-dev/kimen/issues/823))
- **react-native:** link and origin checks (the GenUI origin policy, `KiSource` links and `KiInput type="url"`) reject hostnames that break the right-to-left rule, as the URL standard and browsers do ([#799](https://github.com/kimen-dev/kimen/pull/799))

### Fixed

- **react-native:** Date picker and time input panels open against the whole field at its width, keep the calendar whole on a narrow field and stay inside the screen when their list is taller than it ([#856](https://github.com/kimen-dev/kimen/issues/856))
- **elements:** the top nav's `sticky` description says what it changes ([#841](https://github.com/kimen-dev/kimen/issues/841)); the code block's `scroll` part is described as a Tab stop only when its code overflows ([#853](https://github.com/kimen-dev/kimen/issues/853))
- **all packages:** published descriptions, READMEs and type declarations carry no internal references ([#854](https://github.com/kimen-dev/kimen/issues/854))
- integrator feedback for 0.11 — top-nav divider tokens, Angular tree-shaking, llms version line ([#851](https://github.com/kimen-dev/kimen/pull/851))
- 0.11 review follow-up — changelog Changed section, code-block scroll part, no internal references in published packages ([#855](https://github.com/kimen-dev/kimen/pull/855), [#853](https://github.com/kimen-dev/kimen/issues/853), [#852](https://github.com/kimen-dev/kimen/issues/852), [#854](https://github.com/kimen-dev/kimen/issues/854), [#856](https://github.com/kimen-dev/kimen/issues/856))

## [0.10.1] - 2026-12-08

### Changed

- **elements:** Color picker now fires `input` while the thumb is dragged, at most once a frame, and `change` once the value is confirmed, as the native colour input does. Listeners that only handled `change` keep working ([#825](https://github.com/kimen-dev/kimen/issues/825))
- **elements:** Code block is a named group instead of a region, and its scroll area is a Tab stop only when the code overflows ([#824](https://github.com/kimen-dev/kimen/issues/824))

### Fixed

- **elements:** Combobox marks each chosen option with a trailing check, as Select and menu items do ([#821](https://github.com/kimen-dev/kimen/issues/821))
- **elements:** Textarea accepts `{max}` in `maxlength-error-text`, and the English and Spanish messages are documented ([#822](https://github.com/kimen-dev/kimen/issues/822))
- **elements:** Table repeats its inner focus ring along the sticky header ([#823](https://github.com/kimen-dev/kimen/issues/823))
- **elements:** Calendar shows only the event title in narrow month cells ([#815](https://github.com/kimen-dev/kimen/issues/815))
- **elements:** Tool call status never wraps ([#814](https://github.com/kimen-dev/kimen/issues/814))
- **tokens:** `build-theme` warns about partly changed colour ramps and explains each contrast failure with the token it comes from and the nearest passing value ([#826](https://github.com/kimen-dev/kimen/issues/826))
- **tokens:** `check-theme --contrast` says that it reads what `build-theme` writes, and the onmars check reads its reviewed exceptions ([#812](https://github.com/kimen-dev/kimen/issues/812), [#816](https://github.com/kimen-dev/kimen/issues/816))
- **react-native:** Overlays cover the whole window: dialogs centre in it, full-screen surfaces fill it and pickers open against their field ([#833](https://github.com/kimen-dev/kimen/issues/833))
- **react-native:** Modal scrims darken the page as the web dialog backdrop does ([#834](https://github.com/kimen-dev/kimen/issues/834))
- **react-native:** Dialog keeps its rounded header, fills its confirm action and uses one bar on full screen ([#836](https://github.com/kimen-dev/kimen/issues/836))
- **react-native:** Single-line fields on iOS keep their value centred and grow with larger text ([#835](https://github.com/kimen-dev/kimen/issues/835))
- **react-native:** Select draws a glyph-size chevron, labels its filter and marks no option before a choice ([#837](https://github.com/kimen-dev/kimen/issues/837))
- **react-native:** Tool call frames each payload once and shows its status as a badge ([#839](https://github.com/kimen-dev/kimen/issues/839))
- **react-native:** every component sets `testID` on its outermost view ([#829](https://github.com/kimen-dev/kimen/issues/829))
- **react-native:** exports carry a `default` condition, so Jest resolves them ([#830](https://github.com/kimen-dev/kimen/issues/830))
- **react-native:** a button needs spinner tokens only while it is loading ([#831](https://github.com/kimen-dev/kimen/issues/831))
- **elements, react-native:** the agent docs list properties that have no attribute ([#813](https://github.com/kimen-dev/kimen/issues/813))
- **all packages:** published manifests carry no build scripts or development dependencies, and README links work on npm ([#819](https://github.com/kimen-dev/kimen/issues/819), [#832](https://github.com/kimen-dev/kimen/issues/832))
- **elements:** public API descriptions carry no internal spec references ([#818](https://github.com/kimen-dev/kimen/issues/818))

The darker off thumb for the dark Switch ([#838](https://github.com/kimen-dev/kimen/issues/838)) moves to 0.11.

## [0.10.0] - 2026-12-08

### Added

- **react-native:** first release of `@kimen/react-native`, native components for Expo and bare React Native on the New Architecture. Its automated tests run without a device, and the review on iOS and Android is still open
- **elements, react:** render components on the server. `@kimen/elements/hydrate` returns HTML with declarative shadow roots and lists the token sheets it needs, and `@kimen/react/next` has wrappers for Next Server Components. See [the guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/web-ssr.md) ([#791](https://github.com/kimen-dev/kimen/pull/791), [#794](https://github.com/kimen-dev/kimen/pull/794))
- **tokens:** style native fields, checkboxes, radios, switches, chips and submit buttons before any script runs, with `data-ki-*` attributes on plain HTML ([#791](https://github.com/kimen-dev/kimen/pull/791), [#794](https://github.com/kimen-dev/kimen/pull/794))
- **tokens, react-native:** build your own theme from DTCG tokens. `kimen-tokens build-theme` writes it for web and React Native, and `check-theme --contrast` applies the contrast policy Kimen uses ([#796](https://github.com/kimen-dev/kimen/pull/796))
- **mcp-server, emitter, adapter-mcp-apps, react-native:** offer your own catalog to agents. `createKimenServer` derives discovery, schema and guidance from it, `formatCatalogMarkdown` writes it for agent docs, and MCP Apps and native surfaces render the components you register ([#794](https://github.com/kimen-dev/kimen/pull/794), [#795](https://github.com/kimen-dev/kimen/pull/795))
- **catalog:** check a live batch with `preflightLiveBatch` and validate a serialized catalog with `restoreCatalog` ([#794](https://github.com/kimen-dev/kimen/pull/794))
- **elements, react-native:** dialog `description` and an ID for each opening, a hard character limit for textarea, destinations and metadata in conversation history, and image Blob thumbnails in file cards ([#791](https://github.com/kimen-dev/kimen/pull/791), [#794](https://github.com/kimen-dev/kimen/pull/794))
- **elements:** code input, color picker, combobox, date picker and file upload dispatch native `input` and `change` events once per user edit. Color picker and file upload accept `custom-error` ([#803](https://github.com/kimen-dev/kimen/pull/803))
- tool-call toggle event and passive rows, host clipboard writer for code-block (web and native) ([#770](https://github.com/kimen-dev/kimen/pull/770))
- controlled mode and ki-activate for rating, checkbox and toggle; button disclosure ARIA ([#777](https://github.com/kimen-dev/kimen/pull/777))
- **elements:** opt-in registration of selected tags with their rendering dependencies (spec 304) ([#747](https://github.com/kimen-dev/kimen/pull/747))
- **emitter:** catalog options for MCP hosts — restricted prompts, compact schema, closed tree (spec 301) ([#751](https://github.com/kimen-dev/kimen/pull/751))
- **native:** React Native form fields — checkbox, radio, switch, input, textarea, number input ([#740](https://github.com/kimen-dev/kimen/pull/740))
- **native:** React Native display primitives — avatar, badge, counter, divider, indicator, skeleton, status, feature icon, link ([#741](https://github.com/kimen-dev/kimen/pull/741))
- **native:** React Native overlay primitives — dialog, alert, drawer, popover, tooltip, toast, toaster ([#743](https://github.com/kimen-dev/kimen/pull/743))
- **native:** React Native navigation primitives — tabs, accordion, details, breadcrumb, steps, toolbar, button group, page header ([#742](https://github.com/kimen-dev/kimen/pull/742))
- **native:** React Native AI views — code block, copy button, context meter, plan, reasoning, sources, suggestions, tool call, checkpoint ([#746](https://github.com/kimen-dev/kimen/pull/746))
- **native:** React Native form composites — chips, segments, rating, slider, select, combobox, search, filter bar, form ([#749](https://github.com/kimen-dev/kimen/pull/749))
- **native:** React Native display composites — card, description list, empty state, image, list, note, QR, stat ([#750](https://github.com/kimen-dev/kimen/pull/750))
- **native:** React Native data and time leaves — format date/number, relative time, meter, sparkline, timeline, pagination, calendar ([#752](https://github.com/kimen-dev/kimen/pull/752))
- **native:** React Native date and time composites — date picker, time input, time-slot picker ([#757](https://github.com/kimen-dev/kimen/pull/757))
- **native:** React Native navigation composites — breadcrumb, mobile nav, carousel, tree ([#759](https://github.com/kimen-dev/kimen/pull/759))
- **native:** React Native overlay composites — menu, confirmation, FAB, FAB menu, notifications, show-more ([#760](https://github.com/kimen-dev/kimen/pull/760))
- **native:** React Native data composites — chart and table ([#763](https://github.com/kimen-dev/kimen/pull/763))
- **native:** React Native conversation composites — conversation, conversation list, message, prompt input ([#765](https://github.com/kimen-dev/kimen/pull/765))
- **native:** React Native navigation workflows — toolbar, wizard, wizard step, user menu ([#766](https://github.com/kimen-dev/kimen/pull/766))
- **native:** React Native AI composites — AI label, citation, file card, Markdown, transcript ([#767](https://github.com/kimen-dev/kimen/pull/767))
- **native:** GenUI renderer with per-surface component registries (spec 294) ([#774](https://github.com/kimen-dev/kimen/pull/774))
- **react-native:** native foundation and four pilots (spec 277) ([#734](https://github.com/kimen-dev/kimen/pull/734))
- **react-native:** publish the package with the release set ([#809](https://github.com/kimen-dev/kimen/pull/809))

### Changed

- **Visible changes in the default theme.** No component, attribute, event, slot or token was removed, but these defaults look different in onmars ([#803](https://github.com/kimen-dev/kimen/pull/803), [#795](https://github.com/kimen-dev/kimen/pull/795)):
  - Reading text uses weight 500, and more panels use the card surface with a hairline.
  - Buttons darken on hover so that their label stays legible.
  - Checked rows in menus and comboboxes take the selection tint.
  - Ranked bars and funnels use `--ki-chart-1` when nothing is highlighted, and neutral marks are grey.
  - File upload labels are transparent. Set `--ki-file-upload-row-bg` to color the rows.
- **Charts:** a scatter plot reads a size channel only when it names a quantitative field ([#803](https://github.com/kimen-dev/kimen/pull/803))
- **Material 3:** workflow nodes use the card shape, and their ports no longer cover the labels ([#791](https://github.com/kimen-dev/kimen/pull/791))
- **tokens:** a per-tag sheet carries only the tokens it reads from other families. If you load sheets by tag, include one for each component you use ([#803](https://github.com/kimen-dev/kimen/pull/803))

### Fixed

- **animation:** `list_scenes` reports the canonical families `things-and-quantities` and `ideas-and-language`. The previous filter values `things` and `ideas` remain accepted as deprecated aliases, respectively.
- **elements, react, react-native:** Select keeps its list aligned without CSS anchor positioning, respects an explicit empty value and settles its state before it notifies listeners ([#791](https://github.com/kimen-dev/kimen/pull/791), [#794](https://github.com/kimen-dev/kimen/pull/794))
- **elements:** Enter in a single-line field follows the form's default submit button, and a held key acts once ([#794](https://github.com/kimen-dev/kimen/pull/794))
- **elements:** date picker and calendar start the week on the day of the locale's region ([#791](https://github.com/kimen-dev/kimen/pull/791), [#794](https://github.com/kimen-dev/kimen/pull/794))
- **elements:** Tab order in dialogs that hold media players and image maps, returning to a used video in WebKit, and Select's error ring without JavaScript ([#805](https://github.com/kimen-dev/kimen/pull/805))
- **tokens:** a per-tag stylesheet is never empty ([#744](https://github.com/kimen-dev/kimen/pull/744))
- **elements:** menu label, data-table names, landmarks and entry focus ([#738](https://github.com/kimen-dev/kimen/pull/738))
- **elements:** tours that start open and fixes in the usage examples ([#754](https://github.com/kimen-dev/kimen/pull/754))
- **elements:** calendar names, palette keycaps, board singulars, diff gutters, JSON copy glyph and diagram halo ([#762](https://github.com/kimen-dev/kimen/pull/762))
- **animation:** scene families, fit estimates, poster and call-stack heading ([#735](https://github.com/kimen-dev/kimen/pull/735))
- **elements:** Enter activates the owned default submit, Select ARIA before change, Dialog footer focus ([#768](https://github.com/kimen-dev/kimen/pull/768))
- **native:** current form controller, preserved validation and shared decimal codec ([#753](https://github.com/kimen-dev/kimen/pull/753))
- **native:** list row names, trailing controls and icon marker ([#755](https://github.com/kimen-dev/kimen/pull/755))

## [0.9.0] - 2026-12-02

### Added

- **animation:** add the Kimen Animation foundation (engine, ki-scene-process, scene tokens, opt-in catalog) ([#721](https://github.com/kimen-dev/kimen/pull/721))
- **animation:** Kimen Animation scenes, explainer, agent tools and video export ([#727](https://github.com/kimen-dev/kimen/pull/727))

### Fixed

- **deps:** update sandbox toolchain ([#692](https://github.com/kimen-dev/kimen/pull/692))
- **security:** scope new minimatch advisory exception to tooling ([#728](https://github.com/kimen-dev/kimen/pull/728))
- **test:** prevent timeouts in Elements build scans ([#729](https://github.com/kimen-dev/kimen/pull/729))
- **test:** verify exact samples in MCP video exports ([#730](https://github.com/kimen-dev/kimen/pull/730))

## [0.8.0] - 2026-12-01

### Added

- Kimen 0.8.0 components (integration train) ([#713](https://github.com/kimen-dev/kimen/pull/713))
- **elements:** add ki-data-table ([#696](https://github.com/kimen-dev/kimen/pull/696))

### Changed

- **adapter-mcp-apps:** embed only each profile's token sheets ([#700](https://github.com/kimen-dev/kimen/pull/700))

### Fixed

- **ci:** lint heap, Gitleaks digest false positives and new dev-dependency advisories ([#716](https://github.com/kimen-dev/kimen/pull/716))
- **elements:** render workflow lists declaratively and refresh Firefox drawer baselines ([#715](https://github.com/kimen-dev/kimen/pull/715))

## [0.7.2] - 2026-11-30

### Added

- `ki-input` supports `label-hidden` for compact layouts such as table filters. The required label still names the field.
- `--ki-top-nav-wrap-padding-block-end` controls the clearance below wrapped links and defaults to 8 px in both themes.
- `@kimen/tokens/css/anchor-button` gives a native `<a data-ki-button>` the Kimen button variants, sizes, tones, and interaction states.
- Native anchor children enable navigation before registration in `ki-link`, `ki-breadcrumb-item`, `ki-sidebar-item`, `ki-mobile-nav-item`, `ki-list-item`, `ki-tree-item`, `ki-card`, `ki-source`, `ki-step`, `ki-fab`, `ki-fab-menu-item`, and `ki-pagination`. `ki-audio` accepts a native transcript link in its `transcript` slot.

### Changed

**Migrating from 0.7.1**

- A wrapped `ki-top-nav` uses the new bottom clearance and gives links a minimum height of 44 px on coarse pointers at default density. Let the header grow with its content if you previously fixed its height.
- At large inherited font sizes, `ki-switch` and other inline controls size their hosts to the control. Recheck layouts with compensating margins or hard-coded row heights. The shared button status region sits 1 px higher, including inside the toast dismiss control.
- In an authored linked `ki-card`, a plain click on non-interactive body content follows the header link. Readers can still select body text and use independent footer controls. Use an unlinked card when only the heading should navigate.
- When carrying forward a custom `ki-popover` arrow from an earlier theme, use the panel background, border, and border-width tokens for its paint. The `arrow` part in 0.7.1 and later still controls placement and visibility.

### Fixed

- Theme-checker suggestions use the matching font-size token for a bare line-height ratio and the default unit for other dimensions, including letter spacing.
- Wrapped TopNav link text aligns with the brand, linked logo-and-name brands center vertically, and coarse-pointer targets also cover disclosure and app-bar overflow links.
- Buttons, choices, status indicators, and select triggers avoid an extra line box. Trailing switches center in list rows, explicitly sized copy buttons fill their hosts, and button status text stays within the control height.
- integrator feedback for 0.7.2 — links without JavaScript, label-hidden, top-nav, inline controls ([#690](https://github.com/kimen-dev/kimen/pull/690))

### Docs

- Document native navigation before registration, including button-look anchors and the slots used by navigation rows and link surfaces.
- Clarify border-inclusive padding and label insets for buttons and source counts, and inner-border padding for chips.
- Use `quaternary` for tool actions in table rows, toolbars, message controls, and navigation demos. Document how to center controls whose hosts use block layout.

## [0.7.1] - 2026-11-29

0.7.0 was tagged but never reached npm (its release run stopped at the package size gate), so 0.7.1 is the first published release with every change listed under 0.7.0 below.

### Changed

**Migrating from 0.6.0**

- **`ki-popover` arrow:** it is drawn from two triangles inside the `arrow` part, so `::part(arrow)` with `background-color` or `border-color` no longer recolours it. Recolour the arrow with `--ki-popover-bg`, `--ki-popover-border` and `--ki-popover-border-width`, which also style the panel; keep using the part to place or hide it.

### Fixed

- **elements:** The `ki-popover` arrow joins its outline without a seam or a missing stroke side in Firefox and WebKit at fractional and high-density scales.
- **elements:** In WebKit, a form control written as `disabled="false"` in markup is enabled and submits its value; the engine delivered the upgrade's disabled callback after the attribute was removed, which left `ki-checkbox-group` options and the `ki-select` trigger disabled.
- Firefox and WebKit failures before 0.7.1 (popover arrow, disabled="false", test timing) ([#687](https://github.com/kimen-dev/kimen/pull/687))
- **release:** raise the package size budgets the 0.7.0 batches outgrew ([#685](https://github.com/kimen-dev/kimen/pull/685))

## [0.7.0] - 2026-11-29

### Added

- **tokens:** Check a theme before shipping it with `npx @kimen/tokens check-theme theme.css`, the `kimen-tokens` bin, `checkTheme` from `@kimen/tokens/check-theme`, or the `check_theme` tool of `kimen-mcp`. It reports unknown token names, values a token can never take (including bare zeros used in CSS math), mode overrides and component tokens Kimen never reads (spec 171).
- **elements:** Theme what integrators had to override by hand: outline and toggle hover, `--ki-button-inline-size` for choice cards, top-nav links gap and alignment, `ki-switch` label size and an `end` slot for settings rows, `ki-code-block` `header-hidden` and `--ki-code-keyword-weight`, `ki-link` hover ink, weight and an `end` slot. 96 component tokens that themes could set but no component read now take effect, among them the pressed palettes of every button variant.
- **docs:** Component contracts list each token's Onmars and Material 3 default and group state tokens by variant, tone and state.
- **elements:** `ki-icon` gives its own box the glyph size and the glyph fills it, so any container that sizes the icon sizes the glyph.
- **tokens:** The stylesheet exports are typed for TypeScript 6 strict side-effect imports, with `.css` aliases (`@kimen/tokens/css/core.css`, `@kimen/tokens/css/ki-*.css`…); `?raw` and `?inline` imports stay typed as text.
- **tokens:** The theme checker warns when a floating panel has a translucent fill and its backdrop filter is off (scrims are exempt).
- **elements:** `ki-fab`, the `ki-fab-menu` trigger and `ki-fab-menu-item` get hover and pressed layers per variant (`--ki-fab-hover-*`, `--ki-fab-active-*`) and press scaling when motion is allowed; menu items accept `primary`, `secondary` and `surface`.
- **elements:** Reorderable `ki-chip-group` chips drag from the whole pill, show where they will land between chips or after the last one, and explain the keyboard and pick-and-place modes on the leading grip.
- **elements:** `ki-alert` puts its icon beside the text; `layout="stacked"` keeps the previous layout. `--ki-alert-icon-gap`, `--ki-alert-inline-icon-size` and `--ki-alert-inline-icon-glyph-size` theme it.
- **elements:** `ki-avatar` has a `status` slot that places a `ki-status` on the avatar edge with its own accessible name.
- **elements:** `--ki-select-min-inline-size` sets a select's minimum width (10rem by default), and `--ki-date-picker-nav-disabled-fg` the disabled month arrows.
- **elements:** In development, `ki-rating` warns about an unregistered `icon-name` and about choice labels that still say "star"; an empty `icon-name` uses the star without a warning. The docs show a hearts rating and its glyph colour tokens.
- **docs:** The theming guide explains how to build a theme outside the repository, and the install guides show one module that registers components and loads their token sheets.
- **elements:** A modal `ki-drawer` closes when a click starts and ends on its scrim. It emits a cancelable `ki-close` with `detail.reason === 'backdrop'`, so an application can keep unsaved edits; `close-on-backdrop="false"` turns it off.
- **elements:** In `header` mode, `ki-top-nav` reveals collapsed primary navigation through a disclosure button that keeps the authored links and their `aria-current`.
- **elements:** `ki-conversation` floats a small "Jump to latest" button over the transcript (`--ki-conversation-jump-offset`, `--ki-conversation-jump-shadow`). The jump animates unless reduced motion is on and gives focus back to the log.
- **elements:** `ki-markdown` renders GitHub alerts through `ki-note`, standalone `---`, `***` and `___` lines as `ki-divider`, and task checkboxes like a resting `ki-checkbox`; `--ki-markdown-list-indent` aligns task, ordered and unordered markers.
- **elements:** `ki-confirmation` lays out detail lists in two columns with tokenized spacing, matches its remember option to `ki-checkbox` and shows the tool identifier as inline code beside the question.
- **elements:** `ki-menu` group titles have configurable spacing, including after dividers, and its filter has a themed clear button. `--ki-carousel-intrinsic-inline-size` sets the width a carousel contributes in shrink-to-fit containers. Onmars mobile navigation has tokens for destination states, spacing, motion and the icon indicator outline.
- **tokens:** `checkTheme(css, { theme: 'onmars' })`, `kimen-tokens check-theme --theme onmars` and `theme: "onmars"` in the `check_theme` tool also warn about onmars component rules (control heights and corners, round corners, shadows, status colours and missing hover or pressed tokens) in component families without a reference design. A shadow that aliases a focus ring is a focus halo and is not reported.
- **docs:** The onmars component rules are documented with their visual derivation, control size scale and a design review checklist.
- **elements:** `ki-toolbar variant="inline"` places actions in the page flow, with the floating toolbar's corner and edge and no shadow.
- **elements:** `ki-rating` takes a reflected `tone`, `neutral` (the default) or `primary`; use `primary` when the rating is the focus of the view. `--ki-rating-primary-on-fg` themes it.
- **elements:** New `ki-search` tokens theme the bar states, action corners, query type, row geometry, and the fullscreen action glyph and row height; `--ki-search-bar-focus-ring-offset` and `--ki-search-bar-focus-ring-inset` place the bar's focus ring.
- **elements:** `ki-empty-state surface="card"` gives a standalone empty view the card fill, edge, corner and inset in every theme.
- ⚠️  integrator feedback on 0.6.0 — tokens for every state, top-nav reflow, "false" parsing, theme checker, contract defaults (combined batch) ([#668](https://github.com/kimen-dev/kimen/pull/668))
- ⚠️  second integrator batch on 0.6.0 — field, FAB, alert, counter and overlay fixes (lots D–P) ([#680](https://github.com/kimen-dev/kimen/pull/680))
- ⚠️  third integrator batch on 0.6.0 — drawer, navigation, list, markdown and conversation fixes (lots W1–W13) ([#681](https://github.com/kimen-dev/kimen/pull/681))
- ⚠️  align components outside the onmars essence with the design rules (lots X0–X9) ([#682](https://github.com/kimen-dev/kimen/pull/682))
- ⚠️  **elements:** ki-icon sizes its host and the glyph fills it ([#674](https://github.com/kimen-dev/kimen/pull/674))

### Changed

**Migrating from 0.6.0**

- **Boolean attributes:** the exact string `"false"` is false on every component, a bare or other present value is true, and removing the attribute restores the default. On most components `attr="false"` used to turn the property on; it now turns it off.
- **Outline and toggle buttons** now respond to hover. Move hover overrides to `--ki-button-outline-hover-*` or `--ki-icon-button-outline-hover-*`; replace width overrides on a choice card's button part with `--ki-button-inline-size: 100%`.
- **Slotted icons** draw at the containing component's icon-size token, which wins over the icon's `size` attribute in those slots.
- **`ki-top-nav` with `collapse-at="none"`** moves its links to a full-width row below the brand and actions when they do not fit, so the header can grow taller.
- **Onmars toast dismiss** uses neutral ink: set `--ki-toast-dismiss-fg: var(--ki-text-primary-high-em)` to keep the primary ink. **Onmars display weights** resolve to 500, the weight Newsreader ships.
- **`ki-confirmation`** needs explicit `approve-label` and `deny-label` (`approveLabel` and `denyLabel` in generated specs); development builds warn when one is missing.
- **Removed tokens:** replace `--ki-input-focus-border` with `--ki-input-focus-ring-color`, `--ki-textarea-focus-border` with `--ki-textarea-focus-ring-color`, and `--ki-select-listbox-elevation` with `--ki-select-listbox-shadow`.
- **Onmars outlined and filled fields** (`ki-input`, `ki-textarea`) take each size's corner radius; filled fields use a neutral tint with a visible hairline on all four sides and show focus with the field ring alone, no bottom indicator. Material 3 keeps its geometry.
- **Onmars FAB:** the md `ki-fab` and the `ki-fab-menu` trigger take `ki-button` lg's footprint and label (48 px, 12 px radius, 20 px icon, 600 label weight), and `lg` and `xl` share `ki-button` xl's (56 px, 14 px radius, 24 px icon, 18 px label; `--ki-fab-lg-font-size`, `--ki-fab-lg-line-height`). FABs and triggers rest at elevation 2 and rise to 3 on hover; the default FAB keeps its tint under the hover and pressed layers. Menu actions are 40 px tall with the medium neutral secondary button palette and stay at elevation 2. Material 3 keeps its geometry.
- **Onmars `ki-select` listbox** is opaque (`--ki-surface-raised`, like `ki-combobox`).
- **`ki-alert`** places its icon beside the text by default; set `layout="stacked"` for the previous look.
- **`ki-avatar`** moves `role="img"` and `aria-label` from the host to its inner box, so a slotted `ki-status` keeps its own name; scripts that read them on the host must read the component's `label` instead.
- **`ki-counter`** paints its separator ring outside the dot, 1 px in onmars and in the page colour (`--ki-surface-base`): the coloured dot keeps its full size, so a count measures 4 px taller. Set `--ki-counter-ring` on a container whose surface differs from the page.
- **`ki-date-picker`** opens its calendar below the field whenever it fits there, and centres it in the window when it fits neither above nor below.
- **Onmars `ki-dialog` footer** padding is 16 px above and below; set `--ki-dialog-footer-padding-block-start` and `--ki-dialog-footer-padding-block-end` to `var(--ki-space-7xl)` for the previous 24 px.
- **Field messages** (help, error, count) no longer give a field its width in a content-sized container.
- **`ki-icon`** sized by its container scales its glyph to that box instead of keeping 1em.
- **Modal `ki-drawer`** closes on a scrim click by default; set `close-on-backdrop="false"` for the previous behaviour.
- **`ki-top-nav` in `header` mode:** collapsed links are no longer menu items. Query them by the link role and move between them with Tab and Shift+Tab; Escape closes the panel and returns focus to its button.
- **Onmars lists** sit in a padded, rounded container with space between rows. Material 3 keeps its list geometry.
- **Onmars mobile navigation** paints the whole current destination with sidebar colours and corners, other destinations take sidebar hover and press feedback, and the floating bar takes the card radius and level-three elevation. Material 3 keeps its icon pill and round bar.
- **`ki-tree`** separates rows with a 2 px gap (`--ki-tree-row-gap`), and `ki-details` and `ki-accordion` headers get a density-scaled inset below.
- **`ki-switch`, `ki-checkbox` and `ki-radio`** with an empty label no longer leave a trailing gap.
- **`ki-markdown`:** a standalone `---` line becomes a divider. Directly under text it still makes a heading, as in CommonMark, so leave a blank line before it for a divider.
- **Onmars `ki-search`:** the bar matches the medium `ki-input` at every density (height, inline padding, 10 px corner, fill, outlined edge, hover fill and edge, focused fill, focus ring and halo, and query size, weight and line height with a 16 px floor on touch), bar actions take the small `ki-icon-button` size and corner, and the docked panel takes the menu surface, edge and inset, with suggestion and recent rows sized like menu items. Fullscreen actions (Back, Clear and recent removal) match the large `ki-icon-button` (48 px, 12 px corner, 24 px glyph). Move fullscreen overrides of the shared fill, bar height, active option fill, action size and action radius to `--ki-search-modal-bg`, `--ki-search-modal-bar-height`, `--ki-search-modal-option-active-bg`, `--ki-search-view-control-size` and `--ki-search-view-control-radius`, and of the row height to `--ki-search-modal-row-height`.
- **Onmars `ki-toolbar`** is at least 48 px tall, with 12 px floating and inline corners, the card surface and a hairline edge. Examples use neutral `quaternary` actions and keep `ghost` for link-style actions. Material 3 keeps its geometry.
- **Onmars choice controls:** `ki-chip` rests at the small button corner and a selected filter takes the secondary toggle fill as a pill, with its own corner token. `ki-suggestion` follow-ups use small neutral secondary button styling, hover layer included (`--ki-suggestion-hover-overlay`), starters the card corner, and a pressed suggestion scales to 98 % when motion is allowed. The selected `ki-segmented-control` segment takes a flat secondary toggle fill with matching ink. Material 3 keeps its look.
- **Onmars `ki-carousel`** arrows rest, hover and press like a small outline `ki-icon-button` (pressed, they dip to 96 % with the glyph at 92 % when motion is allowed), and slides and viewports take the card corner, in the full-screen layout too. Material 3 keeps its look.
- **Onmars `ki-rating`** fills glyphs with neutral ink, or with the link accent for `tone="primary"`; empty glyphs keep the outline ink and Material 3 keeps its palette. Set `--ki-rating-on-fg: var(--ki-text-warning-high-em)` for the previous colour.
- **Onmars `ki-slider`** has a rounded rectangular grip like the switch thumb, a progress-style rail and stronger interval marks; a disabled grip looks like a disabled switch thumb. Material 3 keeps its look, except that its disabled grip edge no longer rises under more contrast.
- **Onmars `ki-audio`** sits on the card surface, and its playback speed control looks like a small `ki-select`, select ink included, while mute keeps the quaternary ink.
- **Onmars `ki-empty-state`** is transparent with a 24 px inset by default, to sit inside lists, tables and panels; set `surface="card"` for a standalone view.
- **Onmars `ki-pagination`:** numbered page controls take the medium button corner, the previous and next arrows use the page numbers' ink and hover, and linked chevrons match the icon button glyph size.
- **Onmars `ki-sources`:** the summary is a small secondary button (size, corner, edge, surface, label inset, hover layer and a slight dip when pressed) with a chevron that points up while the list is open and turns at once under reduced motion. Material 3 keeps its native summary.
- **Onmars mobile navigation bar** is 56 px tall, like an extra-large button (`--ki-mobile-nav-height` is `3.5rem`, was `4rem`), and its current icon box is 24 px (`--ki-mobile-nav-indicator-block-size` is `1.5rem`, was `1.75rem`). Material 3 keeps its 64 px bar and 28 px pill.
- **Onmars `ki-ai-label`:** the small disclosure takes the 24 px control step and its 6 px corner, and the interactive mark shows the filled secondary button's hover and pressed layers, dipping to 98 % when pressed if motion is allowed.
- **Onmars top navigation and app bars** use a 56 px control row. Tall app bars fit their heading and optional subtitle below it (`--ki-app-bar-title-fit`: 1 fits the visible title rows, 0 keeps fixed theme heights) and collapse back to 56 px. Small top navigation and small app bars use the 48 px step, and their menu trigger takes a medium icon button's 10 px corner (`--ki-top-nav-trigger-radius`). The extra-large app bar sets its heading in the display typeface one heading step up (`--ki-app-bar-xl-title-font-family`, `--ki-app-bar-xl-title-size`, `--ki-app-bar-xl-title-line-height`). Material 3 keeps its heights.
- **Onmars `ki-sidebar`** rows and their toggle use the 40 px step with 10 px corners, and mobile navigation destinations keep the sidebar row corner, now 10 px. **Onmars `ki-prompt-input`** uses a 12 px corner for its 48 px composer.

**Breaking changes**

- align components outside the onmars essence with the design rules (lots X0–X9)  ([#682](https://github.com/kimen-dev/kimen/pull/682))
  onmars toolbar defaults now use the lg control scale
  and a card surface.
- third integrator batch on 0.6.0 — drawer, navigation, list, markdown and conversation fixes (lots W1–W13)  ([#681](https://github.com/kimen-dev/kimen/pull/681))
  Modal drawers now dismiss on a backdrop click by default.
  Set close-on-backdrop="false" to retain the previous behavior.
- second integrator batch on 0.6.0 — field, FAB, alert, counter and overlay fixes (lots D–P)  ([#680](https://github.com/kimen-dev/kimen/pull/680))
  Onmars explicit fields change radius, border, and focus geometry.
- **elements:** ki-icon sizes its host and the glyph fills it  ([#674](https://github.com/kimen-dev/kimen/pull/674))
  a width or height set on a ki-icon now scales its glyph
  to that box instead of leaving it at the surrounding font size; the icon
  also keeps its size in a flex row that runs out of room.
- integrator feedback on 0.6.0 — tokens for every state, top-nav reflow, "false" parsing, theme checker, contract defaults (combined batch)  ([#668](https://github.com/kimen-dev/kimen/pull/668))

### Fixed

- **elements:** `ki-dialog` stays open when it is reopened before the browser reports the previous close.
- **elements:** A field's width no longer jumps when validation replaces its help with an error; `ki-code-input` cells keep their size on a centred OTP screen and still shrink to fit narrow containers.
- **elements:** A focused outlined or filled field keeps its focused paint under the pointer.
- **elements:** The `ki-date-picker` month arrows look disabled when `min` or `max` block them, and the calendar no longer shrinks into a scrolling strip in short windows.
- **elements:** The `ki-alert` icon is centred on the first line of its heading or message.
- **elements:** Presence dots sit on the edge of a round `ki-avatar` at every size, and a `ki-counter` with `for` and `dot` is anchored to its trigger again.
- **elements:** The `ki-tooltip` arrow joins its bubble without a hairline seam at fractional positions (zoom, 125 % scaling).
- **docs:** The input "native form submission" demo puts Subscribe in the field's `action` slot, the popover filters demo groups its checkboxes, and the skeleton demo gives its region a width.
- **elements:** Expanded `lg` and `xl` `ki-top-nav` app bars keep the heading and subtitle below the controls and grow with the text; the scroll collapse still animates.
- **elements:** `ki-tabs` no longer shows a vertical scrollbar while a tab is pressed, and `ki-stack` no longer changes inherited text alignment.
- **elements:** `ki-sidebar` rows stay still while the panel collapses, slotted SVGs size correctly in both modes, and group headings have room above the current destination. `ki-menu`'s filter insets the action text and rings its search icon, field and clear button on focus.
- **elements:** Double-clicking a tree row, a disclosure summary or a tab no longer selects text (labels stay selectable by dragging), and `ki-button`, `ki-code-block` and `ki-slider` also block selection in WebKit.
- **elements:** `ki-carousel` fills the available width and reserves room for its tallest slide, so its controls stay in place; the last `multi-browse` slide keeps its large width.
- **elements:** `ki-prompt-input` shows one focus ring around the composer, keeps its width in shrink-to-fit layouts and grows through soft wraps.
- **elements:** In list rows, the visible track of a bare `ki-switch` lines up with trailing text and badges.
- **elements:** `ki-fab` and `ki-fab-menu` buttons show pressed feedback while Space is held, in every browser, and do not scale under reduced motion.
- **deps:** update sandbox toolchain ([#652](https://github.com/kimen-dev/kimen/pull/652))
- **tokens:** type the stylesheet exports for TypeScript 6 ([#675](https://github.com/kimen-dev/kimen/pull/675))

## [0.6.0] - 2026-11-27

### Added

- **emitter:** Match model glyph choices to the host's `icons` list, shorten catalog prompts with `verbosity: 'compact'`, and declare exact field keys for named button actions in strict schemas and tools (specs 168–170).
- **emitter:** add host icon vocabularies, compact prompts, and strict collection ([#657](https://github.com/kimen-dev/kimen/pull/657))

## [0.5.0] - 2026-11-27

### Changed

- **elements:** ship one glyph declaration and no duplicate llms summary ([#645](https://github.com/kimen-dev/kimen/pull/645))
- **elements:** shorten Stencil-generated vDOM keys ([#650](https://github.com/kimen-dev/kimen/pull/650))
- ⚠️  **elements:** serve ./loader from the per-component modules ([#648](https://github.com/kimen-dev/kimen/pull/648))
- **elements:** share shadow styles across chunks ([#654](https://github.com/kimen-dev/kimen/pull/654))
- **react:** slim the generated wrapper runtime ([#649](https://github.com/kimen-dev/kimen/pull/649))
- **tokens:** make the core and tag sheets the documented default ([#644](https://github.com/kimen-dev/kimen/pull/644))
- **tokens:** drop the private foundations from the full sheet ([#647](https://github.com/kimen-dev/kimen/pull/647))
- **tokens:** ship Newsreader at weight 500 ([#651](https://github.com/kimen-dev/kimen/pull/651))

**Breaking changes**

- **elements:** align event and form contracts with behaviour  ([#656](https://github.com/kimen-dev/kimen/pull/656))
  Dialog close events always set cancelable. Only fullscreen
  Escape and the header close button accept a veto. Seventeen notification events
  now have cancelable set to false. Code block copy results originate on the code
  block. Disabled textarea, checkbox, switch and prompt input values leave form
  data immediately.
  * chore: regenerate the public API snapshot after merging main
- **elements:** drop componentOnReady from the element types  ([#655](https://github.com/kimen-dev/kimen/pull/655))
- **elements:** serve ./loader from the per-component modules  ([#648](https://github.com/kimen-dev/kimen/pull/648))

### Removed

- **elements:** **Breaking:** `HTMLKi*Element` types no longer declare
  `componentOnReady()`. Await `customElements.whenDefined(tag)` for
  registration and wait for the component's first render if you need its DOM.

### Fixed

- ⚠️  **elements:** drop componentOnReady from the element types ([#655](https://github.com/kimen-dev/kimen/pull/655))
- ⚠️  **elements:** align event and form contracts with behaviour ([#656](https://github.com/kimen-dev/kimen/pull/656))

## [0.4.0] - 2026-11-26

### Added

- **adapter-mcp-apps:** publish form and data surface documents (spec 165) ([#629](https://github.com/kimen-dev/kimen/pull/629))
- **tokens:** core and per-component token sheets (spec 166) ([#630](https://github.com/kimen-dev/kimen/pull/630))

### Changed

- **catalog:** parse with zod/mini and keep guidance prose out of the GenUI host ([#634](https://github.com/kimen-dev/kimen/pull/634))
- **elements:** compile the Stencil runtime into the per-component modules ([#636](https://github.com/kimen-dev/kimen/pull/636))
- **react:** ship the output target runtime instead of its build tooling ([#633](https://github.com/kimen-dev/kimen/pull/633))

### Fixed

- **adapter-mcp-apps:** declare SURFACE_DOCUMENT as string, not as its own text ([#628](https://github.com/kimen-dev/kimen/pull/628))
- **deps:** update dependency astro to v7.4.13 ([#637](https://github.com/kimen-dev/kimen/pull/637))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.328 ([#641](https://github.com/kimen-dev/kimen/pull/641))
- **elements:** bundle the lazy loader with Vite and esbuild ([#632](https://github.com/kimen-dev/kimen/pull/632))
- **elements:** export the ki-top-nav types its declarations use ([#638](https://github.com/kimen-dev/kimen/pull/638))

## [0.3.0] - 2026-11-25

### Changed

- **release:** every package publishes only what its exports reach, ships source
  maps that embed their sources, and has a tarball and unpacked size budget;
  the ten packages together shrink from about 7.6 MB to 5.3 MB packed
  ([#621](https://github.com/kimen-dev/kimen/pull/621),
  [#623](https://github.com/kimen-dev/kimen/pull/623))

### Removed

- **elements:** **Breaking:** `@kimen/elements` no longer publishes `dist/cjs`,
  the Stencil collection (`collection`, `collection:main`) or the `dist/kimen`
  browser build (`unpkg`). Every export resolves as before; a bare
  `https://unpkg.com/@kimen/elements` URL no longer serves a script. See the
  [migration guide](./docs/migrations/package-outputs-0.3.0.md)
  ([#621](https://github.com/kimen-dev/kimen/pull/621),
  [#624](https://github.com/kimen-dev/kimen/pull/624))

### Fixed

- **elements:** let a ki-table frame scroll natively from the arrow keys ([#625](https://github.com/kimen-dev/kimen/pull/625))
- **release:** let a feat raise the minor version whatever its scope ([#610](https://github.com/kimen-dev/kimen/pull/610))
- **release:** keep TypeScript build info out of the published packages ([#611](https://github.com/kimen-dev/kimen/pull/611))
- **release:** publish only what consumers use ([#621](https://github.com/kimen-dev/kimen/pull/621))
- **release:** publish the two generated modules without a source map ([#623](https://github.com/kimen-dev/kimen/pull/623))

## [0.2.1] - 2026-11-25

### Added

- **release:** publish the generative UI packages and framework wrappers ([#609](https://github.com/kimen-dev/kimen/pull/609))

### Fixed

- **catalog:** close the built-in open unions over their documented values (spec 164) ([#606](https://github.com/kimen-dev/kimen/pull/606))
- **deps:** update sandbox toolchain ([#603](https://github.com/kimen-dev/kimen/pull/603))

## [0.2.0] - 2026-11-24

### Added

- **adapter-mcp-apps:** MCP Apps surfaces change without a full repaint (157) ([#567](https://github.com/kimen-dev/kimen/pull/567))
- **adapter-mcp-apps:** show a waiting placeholder until a spec paints (spec 163) ([#598](https://github.com/kimen-dev/kimen/pull/598))
- **catalog:** repair live-surface focus and clear forced numbers (spec 155) ([#566](https://github.com/kimen-dev/kimen/pull/566))
- **catalog:** let an action collect other fields' values (spec 153) ([#570](https://github.com/kimen-dev/kimen/pull/570))
- **catalog:** bind an action per event (spec 154) ([#575](https://github.com/kimen-dev/kimen/pull/575))
- **catalog:** reset a live control once an action delivered it (spec 155 S9–S14) ([#578](https://github.com/kimen-dev/kimen/pull/578))
- **catalog:** read-only native tables (spec 158) ([#579](https://github.com/kimen-dev/kimen/pull/579))
- **catalog:** deliver a surface's actions within an action-rate budget (spec 162) ([#589](https://github.com/kimen-dev/kimen/pull/589))
- **elements:** custom-error on twelve form controls (spec 156) ([#569](https://github.com/kimen-dev/kimen/pull/569))
- **elements:** ki-carousel rotates at most once every 5000 ms (spec 123 A1) ([#588](https://github.com/kimen-dev/kimen/pull/588))
- **elements:** ki-button link mode and content alignment tokens (integrator 0.1.3, items 2-3) ([#593](https://github.com/kimen-dev/kimen/pull/593))
- **elements:** ki-top-nav collapse-at="none" wraps links instead of collapsing ([#590](https://github.com/kimen-dev/kimen/pull/590))
- **elements:** color Gherkin in ki-code-block (integrator 0.1.3, item 4) ([#587](https://github.com/kimen-dev/kimen/pull/587))
- **tokens:** give the switch thumb its own shadow token and name md in size descriptions ([#585](https://github.com/kimen-dev/kimen/pull/585))
- **tokens:** preference modes win over any theme ([#592](https://github.com/kimen-dev/kimen/pull/592))

### Fixed

- **agents:** version the plugin with each release; clarify region theming and css/base ([#584](https://github.com/kimen-dev/kimen/pull/584))
- **catalog:** keep the person's unsent input out of the agent's reach (spec 159) ([#574](https://github.com/kimen-dev/kimen/pull/574))
- **catalog:** a forced override hands back only the props it names (spec 160) ([#577](https://github.com/kimen-dev/kimen/pull/577))
- **catalog:** open the browser bubble on the field that takes the focus (spec 153 S13) ([#597](https://github.com/kimen-dev/kimen/pull/597))
- **deps:** update sandbox toolchain ([#553](https://github.com/kimen-dev/kimen/pull/553))
- **elements:** keep a custom error set during a checkbox toggle; disabled switch validity ([#573](https://github.com/kimen-dev/kimen/pull/573))
- **elements:** keep a dialog opener's popup ARIA and cancel middle clicks on a loading link ([#596](https://github.com/kimen-dev/kimen/pull/596))
- **mutation:** unblock the daily mutation run and its stale specs ([#571](https://github.com/kimen-dev/kimen/pull/571))
- **scripts:** stop background git maintenance in generated-sync fixtures ([#576](https://github.com/kimen-dev/kimen/pull/576))

## [0.1.3] - 2026-11-21

### Fixed

- **deps:** update dependency @astrojs/starlight to v0.43.1 ([#551](https://github.com/kimen-dev/kimen/pull/551))
- **elements:** component fixes from the 0.1.1 integrator feedback (items 2, 3, 4, 7, 8, 9, 10) ([#558](https://github.com/kimen-dev/kimen/pull/558))
- **elements:** never clip ki-avatar initials, only the portrait ([#564](https://github.com/kimen-dev/kimen/pull/564))
- **ki-date-picker:** show an outside value written before a commit renders ([#559](https://github.com/kimen-dev/kimen/pull/559))
- **tokens:** theming fixes from the 0.1.1 integrator feedback (items 1, 5, 6, 11, 12, color-scheme) ([#557](https://github.com/kimen-dev/kimen/pull/557))

## [0.1.2] - 2026-11-21

### Added

- **agents:** bundle a pinned kimen-mcp in the plugin, Gemini extension, install links and MCP Registry metadata ([#519](https://github.com/kimen-dev/kimen/pull/519))

### Fixed

- design-system review of 2026-11-20 (items 1–12) ([#548](https://github.com/kimen-dev/kimen/pull/548))
- design-review follow-ups (M3 low-em inks, neutral alert icon, DESIGN.md) ([#552](https://github.com/kimen-dev/kimen/pull/552))
- **catalog:** offer specs only the stock glyph selection (069 S14) ([#556](https://github.com/kimen-dev/kimen/pull/556))
- **deps:** update dependency astro to v7.4.12 ([#546](https://github.com/kimen-dev/kimen/pull/546))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.324 ([#545](https://github.com/kimen-dev/kimen/pull/545))

## [0.1.1] - 2026-11-20

### Fixed

- **deps:** update dependency @astrojs/starlight to v0.43.0 ([#542](https://github.com/kimen-dev/kimen/pull/542))
- **elements:** clear Firefox's labelled-by cache after aria snapshots ([#543](https://github.com/kimen-dev/kimen/pull/543))

## [0.1.0] - 2026-11-20

### Added

- `@kimen/tokens`: new public `--ki-*` tokens for visual effects and surface sizes — a
  six-step elevation shadow ramp, glass effect recipes with backdrop blur,
  3px scheme-aware focus rings, and a dedicated surface-size scale that gives
  dialogs, tooltips and listboxes real min/max dimensions instead of reusing
  the spacing scale.
- `@kimen/tokens`: the material3 theme is now a complete, faithful Material
  Design 3 baseline — tonal palettes, state layers, the full type scale,
  shape corner scale, elevation levels, and motion durations/easings — still
  opt-in via `data-ki-theme="material3"` plus `@kimen/tokens/css/material3`.
- Pixel-exact visual regression gate covering 60 deterministic
  component-state galleries (20 components × onmars light/dark + material3
  light) with vendored fonts and zero-mismatch tolerance. Ships disarmed
  (loud skips); it arms once the linux baselines are minted in CI and
  committed (see `packages/elements/browser-tests/README.md`).
- Fase 0 factory — pnpm+Nx monorepo, deterministic layer, kimen workflow ([274d90ea](https://github.com/kimen-dev/kimen/commit/274d90ea))
- Storybook 10 component workshop + GitHub Pages docs deploy ([#5](https://github.com/kimen-dev/kimen/pull/5))
- harden project integrity ([#36](https://github.com/kimen-dev/kimen/pull/36))
- consolidate the visual-fidelity train onto main (fases T, M3, V, Q, D) ([#50](https://github.com/kimen-dev/kimen/pull/50))
- Refine component styling and motion and update the Storybook examples ([#101](https://github.com/kimen-dev/kimen/pull/101))
- GenUI review batch — catalog hardening + @kimen/emitter + framework wrappers ([#150](https://github.com/kimen-dev/kimen/pull/150))
- **adapter-a2ui:** A2UI protocol adapter — render through the guardrail (spec 029) ([#59](https://github.com/kimen-dev/kimen/pull/59))
- **adapter-a2ui:** accept A2UI 1.0 alongside 0.9.1 (spec 039) ([#279](https://github.com/kimen-dev/kimen/pull/279))
- **adapter-mcp-apps:** expose Kimen surfaces to MCP Apps hosts (spec 030) ([#60](https://github.com/kimen-dev/kimen/pull/60))
- ⚠️  **adapter-mcp-apps:** deliver a complete, themed surface document ([#261](https://github.com/kimen-dev/kimen/pull/261))
- **adapter-mcp-apps:** relay acknowledged surface actions to the model (spec 040) ([#283](https://github.com/kimen-dev/kimen/pull/283))
- **agents:** add the Connect your agent guide and the kimen agent plugin ([#510](https://github.com/kimen-dev/kimen/pull/510))
- **agents:** npx skills install and a plugin eval suite for the kimen plugin ([#517](https://github.com/kimen-dev/kimen/pull/517))
- **button:** forward host aria-description to the delegated inner button ([#32](https://github.com/kimen-dev/kimen/pull/32))
- **catalog:** neutral runtime catalog with schema validation at the genui boundary ([#57](https://github.com/kimen-dev/kimen/pull/57))
- **catalog:** guarded renderer — untrusted specs render only through the catalog ([#58](https://github.com/kimen-dev/kimen/pull/58))
- **catalog:** consumer catalog registration — createCatalog + catalog-in-use threading (spec 032) ([#148](https://github.com/kimen-dev/kimen/pull/148))
- **catalog:** live surface with stable node ids and atomic id-addressed batches (spec 035) ([#191](https://github.com/kimen-dev/kimen/pull/191))
- ⚠️  **catalog:** reject inaccessible, out-of-range and unsafe-URL specs ([#260](https://github.com/kimen-dev/kimen/pull/260))
- **catalog:** native primitives for text, layout and images in generated UI (spec 037) ([#280](https://github.com/kimen-dev/kimen/pull/280))
- **catalog:** reserve style, class, slot and id prop names (032 S19-S20) ([#282](https://github.com/kimen-dev/kimen/pull/282))
- **elements:** ki-button — five-level emphasis, tone, tokens-only styling (002) ([#4](https://github.com/kimen-dev/kimen/pull/4))
- **elements:** agent surfaces — custom-elements manifest + llms.txt pipeline (017) ([#10](https://github.com/kimen-dev/kimen/pull/10))
- **elements:** ki-card — slotted regions with empty-collapse, tokens-only (009) ([#9](https://github.com/kimen-dev/kimen/pull/9))
- **elements:** ki-input — native text field with ElementInternals form participation (003) ([#11](https://github.com/kimen-dev/kimen/pull/11))
- **elements:** ki-checkbox — native toggle with zero aria and deliberate barrel (006) ([#12](https://github.com/kimen-dev/kimen/pull/12))
- **elements:** ki-textarea — multiline sibling of ki-input, enter never submits (004) ([#13](https://github.com/kimen-dev/kimen/pull/13))
- **elements:** ki-badge — zero-js five-tone status pill (010) ([#14](https://github.com/kimen-dev/kimen/pull/14))
- **elements:** ki-switch — immediate on/off setting, apg switch pattern (008) ([#15](https://github.com/kimen-dev/kimen/pull/15))
- **elements:** ki-alert — persistent inline message, five tones, live-region by tone (011) ([#16](https://github.com/kimen-dev/kimen/pull/16))
- **elements:** ki-radio-group + ki-radio — APG radio group, composite form control (007) ([#17](https://github.com/kimen-dev/kimen/pull/17))
- **elements:** ki-progress — determinate + indeterminate, linear & circular (015) ([#18](https://github.com/kimen-dev/kimen/pull/18))
- **elements:** ki-list + ki-list-item — non-interactive data list (016) ([#19](https://github.com/kimen-dev/kimen/pull/19))
- **elements:** ki-tooltip — supplementary text on hover & focus, aria-description (013) ([#20](https://github.com/kimen-dev/kimen/pull/20))
- **elements:** ki-dialog — modal on native <dialog>, keyboard-safe footer (012) ([#21](https://github.com/kimen-dev/kimen/pull/21))
- **elements:** ki-tabs + ki-tab + ki-tab-panel — APG Tabs, automatic activation (014) ([#22](https://github.com/kimen-dev/kimen/pull/22))
- **elements:** ki-select + ki-option — APG select-only combobox, form-associated (005) ([#23](https://github.com/kimen-dev/kimen/pull/23))
- **elements:** per-component import subpaths in package exports ([#27](https://github.com/kimen-dev/kimen/pull/27))
- **elements:** fase N wave 1 — divider, status, icon-button, avatar and avatar-group ([#52](https://github.com/kimen-dev/kimen/pull/52))
- **elements:** fase N wave 2 — scroller, indicator, video and qr close the catalog at 29 ([#55](https://github.com/kimen-dev/kimen/pull/55))
- ⚠️  **elements:** make llms.txt an index with one document per component ([#263](https://github.com/kimen-dev/kimen/pull/263))
- **elements:** give every form control the native field validation API ([#278](https://github.com/kimen-dev/kimen/pull/278))
- **elements:** field help and error text on form controls (spec 042) ([#291](https://github.com/kimen-dev/kimen/pull/291))
- **elements:** compact region density (spec 045) ([#294](https://github.com/kimen-dev/kimen/pull/294))
- **elements:** give ki-alert the Alert master anatomy with icon and actions slots (011 A1) ([#323](https://github.com/kimen-dev/kimen/pull/323))
- **elements:** loading buttons, field label hints, touch density and touch-size field text (#317-#321) ([#340](https://github.com/kimen-dev/kimen/pull/340), [#317](https://github.com/kimen-dev/kimen/issues/317), [#321](https://github.com/kimen-dev/kimen/issues/321))
- **elements:** a font-family token for component headings ([#347](https://github.com/kimen-dev/kimen/pull/347), [#416](https://github.com/kimen-dev/kimen/pull/416))
- **elements:** themeable switch glyphs ([#345](https://github.com/kimen-dev/kimen/pull/345), [#418](https://github.com/kimen-dev/kimen/pull/418))
- **elements:** solid backgrounds for dialog, tooltip and select listbox ([#343](https://github.com/kimen-dev/kimen/pull/343), [#421](https://github.com/kimen-dev/kimen/pull/421))
- **elements:** four button roles, tertiary deprecated as secondary ([#344](https://github.com/kimen-dev/kimen/pull/344), [#423](https://github.com/kimen-dev/kimen/pull/423))
- **elements:** size axes for fields, tabs, list rows and choice controls ([#316](https://github.com/kimen-dev/kimen/pull/316), [#424](https://github.com/kimen-dev/kimen/pull/424))
- **elements:** add ki-icon with per-icon Lucide imports ([#360](https://github.com/kimen-dev/kimen/pull/360), [#442](https://github.com/kimen-dev/kimen/pull/442))
- **elements:** ki-toast and ki-toaster (spec 049, #353) ([#426](https://github.com/kimen-dev/kimen/pull/426), [#353](https://github.com/kimen-dev/kimen/issues/353))
- **elements:** Add ki-spinner for inline indeterminate activity ([#365](https://github.com/kimen-dev/kimen/pull/365), [#437](https://github.com/kimen-dev/kimen/pull/437))
- **elements:** Add neutral stack and grid layout elements ([#361](https://github.com/kimen-dev/kimen/pull/361), [#438](https://github.com/kimen-dev/kimen/pull/438))
- **elements:** Add the static Note component ([#359](https://github.com/kimen-dev/kimen/pull/359), [#440](https://github.com/kimen-dev/kimen/pull/440))
- **elements:** ## Summary ([#351](https://github.com/kimen-dev/kimen/pull/351), [#441](https://github.com/kimen-dev/kimen/pull/441))
- **elements:** Add the Counter component ([#356](https://github.com/kimen-dev/kimen/pull/356), [#443](https://github.com/kimen-dev/kimen/pull/443))
- **elements:** ## Summary ([#362](https://github.com/kimen-dev/kimen/pull/362), [#444](https://github.com/kimen-dev/kimen/pull/444))
- **elements:** Add CheckboxGroup and map A2UI multiple selection ([#367](https://github.com/kimen-dev/kimen/pull/367), [#445](https://github.com/kimen-dev/kimen/pull/445))
- **elements:** Add variants and primary activation to ki-card ([#379](https://github.com/kimen-dev/kimen/pull/379), [#446](https://github.com/kimen-dev/kimen/pull/446))
- **elements:** Add segmented controls ([#381](https://github.com/kimen-dev/kimen/pull/381), [#450](https://github.com/kimen-dev/kimen/pull/450))
- **elements:** Add Chip and Chip Group ([#355](https://github.com/kimen-dev/kimen/pull/355), [#448](https://github.com/kimen-dev/kimen/pull/448))
- **elements:** add ki-skeleton ([#385](https://github.com/kimen-dev/kimen/pull/385), [#449](https://github.com/kimen-dev/kimen/pull/449))
- **elements:** Add `<ki-button-group>` ([#382](https://github.com/kimen-dev/kimen/pull/382), [#451](https://github.com/kimen-dev/kimen/pull/451))
- **elements:** Add the anchored action menu ([#352](https://github.com/kimen-dev/kimen/pull/352), [#452](https://github.com/kimen-dev/kimen/pull/452))
- **elements:** add ki-stat ([#395](https://github.com/kimen-dev/kimen/pull/395), [#454](https://github.com/kimen-dev/kimen/pull/454))
- **elements:** let ki-button open ki-dialog with invoker commands ([#368](https://github.com/kimen-dev/kimen/pull/368), [#447](https://github.com/kimen-dev/kimen/pull/447))
- **elements:** add <ki-empty-state> (EmptyState) ([#393](https://github.com/kimen-dev/kimen/pull/393), [#461](https://github.com/kimen-dev/kimen/pull/461))
- **elements:** Add localized Format elements ([#386](https://github.com/kimen-dev/kimen/pull/386), [#458](https://github.com/kimen-dev/kimen/pull/458))
- **elements:** add ki-copy-button ([#366](https://github.com/kimen-dev/kimen/pull/366), [#456](https://github.com/kimen-dev/kimen/pull/456))
- **elements:** add <ki-fab> (FAB and extended FAB) ([#401](https://github.com/kimen-dev/kimen/pull/401), [#471](https://github.com/kimen-dev/kimen/pull/471))
- **elements:** add <ki-slider> (Slider) ([#387](https://github.com/kimen-dev/kimen/pull/387), [#469](https://github.com/kimen-dev/kimen/pull/469))
- **elements:** Add the anchored Popover component ([#363](https://github.com/kimen-dev/kimen/pull/363), [#453](https://github.com/kimen-dev/kimen/pull/453))
- **elements:** add <ki-breadcrumb> (Breadcrumb) ([#392](https://github.com/kimen-dev/kimen/pull/392), [#462](https://github.com/kimen-dev/kimen/pull/462))
- **elements:** Add Stepper for named task progress ([#394](https://github.com/kimen-dev/kimen/pull/394), [#459](https://github.com/kimen-dev/kimen/pull/459))
- **elements:** add <ki-table> (Table) ([#354](https://github.com/kimen-dev/kimen/pull/354), [#463](https://github.com/kimen-dev/kimen/pull/463))
- **elements:** add <ki-ai-label> (AILabel) ([#398](https://github.com/kimen-dev/kimen/pull/398), [#466](https://github.com/kimen-dev/kimen/pull/466))
- **elements:** add <ki-code-block> (CodeBlock) ([#369](https://github.com/kimen-dev/kimen/pull/369), [#495](https://github.com/kimen-dev/kimen/pull/495))
- **elements:** add <ki-conversation> and <ki-message> (Conversation) ([#371](https://github.com/kimen-dev/kimen/pull/371), [#485](https://github.com/kimen-dev/kimen/pull/485))
- **elements:** add <ki-confirmation> (Confirmation) ([#374](https://github.com/kimen-dev/kimen/pull/374), [#465](https://github.com/kimen-dev/kimen/pull/465))
- **elements:** add the action slot to ki-input (InputAction) ([#383](https://github.com/kimen-dev/kimen/pull/383), [#467](https://github.com/kimen-dev/kimen/pull/467))
- **elements:** add <ki-combobox> (Combobox) ([#375](https://github.com/kimen-dev/kimen/pull/375), [#468](https://github.com/kimen-dev/kimen/pull/468))
- **elements:** Add native Details and Accordion ([#364](https://github.com/kimen-dev/kimen/pull/364), [#455](https://github.com/kimen-dev/kimen/pull/455))
- **elements:** add a toggle mode to ki-icon-button and ki-button (ToggleIconButton) ([#376](https://github.com/kimen-dev/kimen/pull/376), [#464](https://github.com/kimen-dev/kimen/pull/464))
- **elements:** add <ki-search> (Search) ([#378](https://github.com/kimen-dev/kimen/pull/378), [#472](https://github.com/kimen-dev/kimen/pull/472))
- **elements:** land document 2 components, batch of 24 (+ Renovate) ([#505](https://github.com/kimen-dev/kimen/pull/505))
- **elements:** add <ki-carousel> (Carousel) ([#413](https://github.com/kimen-dev/kimen/pull/413), [#492](https://github.com/kimen-dev/kimen/pull/492))
- **elements:** land document 2 components, batch 2 (Sources, InteractiveList, InputVariants, FullscreenDialog) ([#509](https://github.com/kimen-dev/kimen/pull/509))
- **mcp-server:** Kimen MCP server over stdio (spec 038) ([#281](https://github.com/kimen-dev/kimen/pull/281))
- **meta:** unscoped kimen placeholder package ([6884be1a](https://github.com/kimen-dev/kimen/commit/6884be1a))
- **sandbox:** vendor-agnostic loop agents (Claude Code + Codex CLI) ([e11d0bdb](https://github.com/kimen-dev/kimen/commit/e11d0bdb))
- **sandbox:** two-command UX with ChatGPT-subscription Codex ([e01d0534](https://github.com/kimen-dev/kimen/commit/e01d0534))
- **site:** ship redesigned landing, docs shell, and playground ([#127](https://github.com/kimen-dev/kimen/pull/127))
- **site:** publish the site at kimen.dev from Cloudflare Pages ([#134](https://github.com/kimen-dev/kimen/pull/134))
- **site:** redesign kimen.dev to onmars v2 ([#499](https://github.com/kimen-dev/kimen/pull/499), [#504](https://github.com/kimen-dev/kimen/pull/504))
- **tokens:** build the onmars theme for light and dark schemes ([0aaad79e](https://github.com/kimen-dev/kimen/commit/0aaad79e))
- **tokens:** declare each token once and theme by subtree ([#259](https://github.com/kimen-dev/kimen/pull/259))
- **tokens:** deprecate the 85 component tokens nothing paints (spec 041) ([#289](https://github.com/kimen-dev/kimen/pull/289))
- **tokens:** more contrast and reduced transparency modes (specs 043, 044) ([#292](https://github.com/kimen-dev/kimen/pull/292))
- **tokens:** let a theme turn the backdrop filter off ([#342](https://github.com/kimen-dev/kimen/pull/342), [#422](https://github.com/kimen-dev/kimen/pull/422))
- **tokens:** opt-in font stylesheets for the themes ([#346](https://github.com/kimen-dev/kimen/pull/346), [#420](https://github.com/kimen-dev/kimen/pull/420))
- **tokens:** onmars v2 (Calma) theme values ([#341](https://github.com/kimen-dev/kimen/pull/341), [#425](https://github.com/kimen-dev/kimen/pull/425))
- **tooling:** Nx generators for component, feature-spec and adapter ([01f64368](https://github.com/kimen-dev/kimen/commit/01f64368))

### Changed

- `ki-button` updates the styling of its variants. The
  primary variant hover now lightens over a glass shadow stack, secondary becomes
  neutral glass with backdrop blur, bevel borders and exact per-size heights
  (24/32/40/48/56px) render as designed; danger/success primary and disabled
  colors preserve WCAG contrast.
- Components share focus and elevation tokens. The double focus ring (3px glow
  under the opaque WCAG indicator) lands on every form control and tab,
  card/dialog/select-listbox/tooltip move onto the shared elevation ramp,
  and dialog widths now come from the new surface-size tokens.
- Token public API grows additively (no removals) with declared,
  digest-bound effective-value changes; consumers who pinned exact rendered
  values should re-check against the new baseline.
- Test and release infrastructure hardened: browser-test coverage is now
  measured, raw sleeps replaced by condition waits, and package/packaging
  contracts are validated inside release dry runs.

**Breaking changes**

- **elements:** make llms.txt an index with one document per component  ([#263](https://github.com/kimen-dev/kimen/pull/263))
  `EmitterTarget` no longer includes 'anthropic-strict' and
  `DerivationOptions.maxDepth` is removed.
  Scenarios: 033 S20 added, S15 extended, S6 retired.
- **tokens:** let the host scheme win and give material3 dark its tones  ([#262](https://github.com/kimen-dev/kimen/pull/262))
  `EmitterTarget` no longer includes 'anthropic-strict' and
  `DerivationOptions.maxDepth` is removed.
  Scenarios: 033 S20 added, S15 extended, S6 retired.
- **adapter-mcp-apps:** deliver a complete, themed surface document  ([#261](https://github.com/kimen-dev/kimen/pull/261))
  `EmitterTarget` no longer includes 'anthropic-strict' and
  `DerivationOptions.maxDepth` is removed.
  Scenarios: 033 S20 added, S15 extended, S6 retired.
- **catalog:** reject inaccessible, out-of-range and unsafe-URL specs  ([#260](https://github.com/kimen-dev/kimen/pull/260))
  `EmitterTarget` no longer includes 'anthropic-strict' and
  `DerivationOptions.maxDepth` is removed.
  Scenarios: 033 S20 added, S15 extended, S6 retired.
- **adapter-a2ui:** speak A2UI v0.9.1 instead of a v0.8 dialect  ([#190](https://github.com/kimen-dev/kimen/pull/190))
  apply() now takes A2UI v0.9.1 messages only; v0.8-style
  messages are rejected. The protocolVersion and onUserAction options are
  replaced by the per-message version field and onAction (A2UI action
  event). Heading, ListItem, MultilineTextField, Checkbox, Badge, Alert and
  Progress are no longer accepted types: they are not in the basic catalog.
  * docs(adapter-a2ui): describe the A2UI v0.9.1 host flow
  Rewrite the A2UI host guide and the site page for createSurface,
  updateComponents, updateDataModel and deleteSurface, the action and error
  client messages, and the data model held by the adapter. Regenerate
  llms.txt from docs/genui-surfaces.json."
  M	docs/genui-surfaces.json
  M	docs/guides/a2ui-host.md
  M	llms.txt
  M	packages/adapter-a2ui/COMPAT.md
  M	packages/adapter-a2ui/README.md
  M	packages/adapter-a2ui/src/adapter.ts
  M	packages/adapter-a2ui/src/coverage.ts
  A	packages/adapter-a2ui/src/data-model.ts
  M	packages/adapter-a2ui/src/index.ts
  M	packages/adapter-a2ui/src/protocol.ts
  A	packages/adapter-a2ui/src/render-point.ts
  M	packages/adapter-a2ui/src/translate.ts
  A	packages/adapter-a2ui/src/values.ts
  M	packages/adapter-a2ui/tests/adapter.spec.ts
  M	packages/adapter-a2ui/tests/coverage.spec.ts
  A	packages/adapter-a2ui/tests/fixtures/spec-examples.ts
  M	packages/adapter-a2ui/tests/security.spec.ts
  M	site/docs/src/content/docs/guides/a2ui.mdx
  M	specs/029-adapter-a2ui/feature.feature
  M	specs/029-adapter-a2ui/spec.md
- **adapter-mcp-apps:** speak the MCP Apps 2026-01-26 lifecycle  ([#187](https://github.com/kimen-dev/kimen/pull/187))
  METHOD_ACTION, parseEnvelope, ActionMessage,
  ProtocolEnvelope and ToolResultMessage are removed; METHOD_TOOL_RESULT is
  now 'ui/notifications/tool-result'; createSurfaceBridge needs start() and
  a completed handshake before it renders; surfaceToolResult moves the spec
  from _meta.ui.surface to structuredContent.kimenSurface.
  * docs(adapter-mcp-apps): document the MCP Apps 2026-01-26 wire lifecycle
  Update the MCP Apps guide, the site page and the GenUI surface source
  (llms.txt regenerated by build-surfaces) for the ui/initialize handshake,
  ui/notifications/tool-result rendering, the structuredContent payload and
  the app-only kimen_surface_action tool."
  M	docs/genui-surfaces.json
  M	docs/guides/mcp-apps.md
  M	llms.txt
  M	packages/adapter-mcp-apps/COMPAT.md
  M	packages/adapter-mcp-apps/README.md
  M	packages/adapter-mcp-apps/src/bridge.ts
  M	packages/adapter-mcp-apps/src/index.ts
  M	packages/adapter-mcp-apps/src/protocol.ts
  M	packages/adapter-mcp-apps/src/resource.ts
  M	packages/adapter-mcp-apps/src/surface-runtime.ts
  M	packages/adapter-mcp-apps/src/surface-wiring.ts
  M	packages/adapter-mcp-apps/tests/guardrail.spec.ts
  A	packages/adapter-mcp-apps/tests/lifecycle.spec.ts
  M	packages/adapter-mcp-apps/tests/protocol.spec.ts
  M	packages/adapter-mcp-apps/tests/resource.spec.ts
  A	packages/adapter-mcp-apps/tests/spec-messages.ts
  M	packages/adapter-mcp-apps/tests/surface-wiring.spec.ts
  M	site/docs/src/content/docs/guides/mcp-apps.mdx
  M	specs/030-adapter-mcp-apps/feature.feature
  M	specs/030-adapter-mcp-apps/spec.md

### Fixed

- match canonical founder login ([#34](https://github.com/kimen-dev/kimen/pull/34))
- the bare-page contract, the shared focus ring, and 13 false-negative specs ([#63](https://github.com/kimen-dev/kimen/pull/63))
- the five semgrep findings that have kept the security gate red since 17 July ([#70](https://github.com/kimen-dev/kimen/pull/70))
- ⚠️  **adapter-a2ui:** speak A2UI v0.9.1 instead of a v0.8 dialect ([#190](https://github.com/kimen-dev/kimen/pull/190))
- ⚠️  **adapter-mcp-apps:** speak the MCP Apps 2026-01-26 lifecycle ([#187](https://github.com/kimen-dev/kimen/pull/187))
- **angular:** commit the utils.ts that angular-output-target 1.6.0 generates ([#300](https://github.com/kimen-dev/kimen/pull/300))
- **catalog:** emit dist reliably and declare a real exports map ([0be2a95d](https://github.com/kimen-dev/kimen/commit/0be2a95d))
- **catalog:** give each streamed node its own action path ([#185](https://github.com/kimen-dev/kimen/pull/185))
- **catalog:** re-check custom-element tag grammar in the renderers ([#186](https://github.com/kimen-dev/kimen/pull/186))
- **catalog:** fire bound actions on each control's declared activation event ([#189](https://github.com/kimen-dev/kimen/pull/189))
- **catalog:** keep guarded surfaces contained (spec 152) ([#513](https://github.com/kimen-dev/kimen/pull/513))
- **checkbox,switch:** boolean presence semantics survive hydration ([#29](https://github.com/kimen-dev/kimen/pull/29))
- **ci:** give the React wrapper publint/tsc tests an explicit timeout ([#181](https://github.com/kimen-dev/kimen/pull/181))
- **ci:** install Semgrep from a hash-locked lock, in release validation too ([#312](https://github.com/kimen-dev/kimen/pull/312))
- **deps:** renovate rejected the config the semgrep rule asked for ([#78](https://github.com/kimen-dev/kimen/pull/78), [#77](https://github.com/kimen-dev/kimen/issues/77))
- **deps:** node is a floor in this repository, and renovate was pinning it ([#85](https://github.com/kimen-dev/kimen/pull/85))
- **deps:** update dependency @nx/devkit to v23.1.1 ([#92](https://github.com/kimen-dev/kimen/pull/92))
- **deps:** close the three high osv advisories in transitives ([#104](https://github.com/kimen-dev/kimen/pull/104))
- **deps:** pin js-yaml and nanoid so the osv fixes survive lockfile regeneration ([#109](https://github.com/kimen-dev/kimen/pull/109))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.221 ([#133](https://github.com/kimen-dev/kimen/pull/133))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.222 ([#136](https://github.com/kimen-dev/kimen/pull/136))
- **deps:** update dependency @openai/codex to v0.146.1 ([#140](https://github.com/kimen-dev/kimen/pull/140))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.223 ([#142](https://github.com/kimen-dev/kimen/pull/142))
- **deps:** update sandbox toolchain ([#145](https://github.com/kimen-dev/kimen/pull/145))
- **deps:** update dependency astro to v7.2.0 ([#144](https://github.com/kimen-dev/kimen/pull/144))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.226 ([#147](https://github.com/kimen-dev/kimen/pull/147))
- **deps:** close the osv-scan critical and high advisories ([#182](https://github.com/kimen-dev/kimen/pull/182))
- **deps:** update sandbox toolchain ([#153](https://github.com/kimen-dev/kimen/pull/153))
- **deps:** update dependency @astrojs/starlight to v0.42.7 ([#137](https://github.com/kimen-dev/kimen/pull/137))
- **deps:** update dependency @stencil/react-output-target to v1.7.0 ([#158](https://github.com/kimen-dev/kimen/pull/158))
- **deps:** widen peer dependency ranges instead of pinning them ([#197](https://github.com/kimen-dev/kimen/pull/197))
- **deps:** pin dependencies ([#157](https://github.com/kimen-dev/kimen/pull/157))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.314 ([#201](https://github.com/kimen-dev/kimen/pull/201))
- **deps:** admit the dev-deps group's nx and esbuild builds and pin undici 7 ([#205](https://github.com/kimen-dev/kimen/pull/205))
- **deps:** update dependency @stencil/vue-output-target to v0.14.7 ([#202](https://github.com/kimen-dev/kimen/pull/202))
- **deps:** update dependency zod to v4.6.7 ([#203](https://github.com/kimen-dev/kimen/pull/203))
- **deps:** update dependency astro to v7.4.4 ([#214](https://github.com/kimen-dev/kimen/pull/214))
- **deps:** update dependency @astrojs/starlight to v0.42.8 ([#211](https://github.com/kimen-dev/kimen/pull/211))
- **deps:** update dependency @nx/devkit to v23.3.1 ([#212](https://github.com/kimen-dev/kimen/pull/212))
- **deps:** update dependency tslib to v2.9.1 ([#227](https://github.com/kimen-dev/kimen/pull/227))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.315 ([#228](https://github.com/kimen-dev/kimen/pull/228))
- **deps:** update dependency @anthropic-ai/claude-code to v2.1.316 ([#238](https://github.com/kimen-dev/kimen/pull/238))
- **deps:** update nx monorepo to v24 ([#240](https://github.com/kimen-dev/kimen/pull/240))
- **deps:** update dependency astro to v7.4.7 [security] ([#256](https://github.com/kimen-dev/kimen/pull/256))
- **deps:** update dependency @nx/devkit to v24.0.5 ([#252](https://github.com/kimen-dev/kimen/pull/252))
- **deps:** update sandbox toolchain ([#249](https://github.com/kimen-dev/kimen/pull/249))
- **deps:** update dependency @astrojs/starlight to v0.42.10 ([#272](https://github.com/kimen-dev/kimen/pull/272))
- **deps:** update dependency astro to v7.4.10 ([#247](https://github.com/kimen-dev/kimen/pull/247))
- **deps:** update sandbox toolchain ([#285](https://github.com/kimen-dev/kimen/pull/285))
- **deps:** update stencil output targets ([#288](https://github.com/kimen-dev/kimen/pull/288))
- **deps:** update dependency @nx/devkit to v24.0.6 ([#290](https://github.com/kimen-dev/kimen/pull/290))
- **deps:** update dependency @astrojs/starlight to v0.42.11 ([#336](https://github.com/kimen-dev/kimen/pull/336))
- **deps:** stop Renovate editing the hash-locked Semgrep lock ([#338](https://github.com/kimen-dev/kimen/pull/338))
- **deps:** update dependency @openai/codex to v0.169.0 ([#507](https://github.com/kimen-dev/kimen/pull/507))
- **dialog:** boolean presence semantics for close-on-backdrop ([#31](https://github.com/kimen-dev/kimen/pull/31))
- **elements:** ship ESM-only; make public types node16-resolvable ([e32a626a](https://github.com/kimen-dev/kimen/commit/e32a626a))
- **elements:** declare @kimen/tokens workspace dependency for the theming suite ([d23e9b1c](https://github.com/kimen-dev/kimen/commit/d23e9b1c))
- **elements:** anchor the tab start point in the card focus-delegation test ([#54](https://github.com/kimen-dev/kimen/pull/54))
- **elements:** a disabled radio group now looks disabled ([#67](https://github.com/kimen-dev/kimen/pull/67))
- **elements:** the pressed state was unreachable CSS for keyboard users ([#68](https://github.com/kimen-dev/kimen/pull/68))
- **elements:** hover paint that a touch screen cannot take back ([#69](https://github.com/kimen-dev/kimen/pull/69))
- **elements:** bound the animation-settle waits to the remaining test deadline ([#107](https://github.com/kimen-dev/kimen/pull/107))
- **elements:** skip the park hover when the top layer covers the probe ([#112](https://github.com/kimen-dev/kimen/pull/112))
- **elements:** keep the managed ki-tabs tab slot out of the agent surfaces ([#198](https://github.com/kimen-dev/kimen/pull/198))
- **elements:** pressed paints from rest in every input modality ([#71](https://github.com/kimen-dev/kimen/pull/71), [#242](https://github.com/kimen-dev/kimen/pull/242))
- **elements:** close the accessibility gaps axe cannot see ([#258](https://github.com/kimen-dev/kimen/pull/258))
- **elements:** resolve children read by property and survive a move in the document ([#311](https://github.com/kimen-dev/kimen/pull/311))
- **elements:** refine the styling of six components and show disabled states in forced colors ([#325](https://github.com/kimen-dev/kimen/pull/325))
- **elements:** make components and the browser suite work in Firefox and WebKit ([#326](https://github.com/kimen-dev/kimen/pull/326))
- **elements:** dim the ki-select label when disabled, and follow hover and focus ([#350](https://github.com/kimen-dev/kimen/pull/350))
- **elements:** let ki-input shrink with narrow columns ([#348](https://github.com/kimen-dev/kimen/pull/348), [#417](https://github.com/kimen-dev/kimen/pull/417))
- **elements:** keep composed shadow layers when a theme sets an effect to none ([#349](https://github.com/kimen-dev/kimen/pull/349), [#419](https://github.com/kimen-dev/kimen/pull/419))
- **elements:** centre the touch target on the painted control ([#427](https://github.com/kimen-dev/kimen/pull/427), [#432](https://github.com/kimen-dev/kimen/pull/432))
- **elements:** keep component glyphs in sideEffects-honouring bundles ([#524](https://github.com/kimen-dev/kimen/pull/524))
- **elements:** keep a carousel move through a resize observation ([#533](https://github.com/kimen-dev/kimen/pull/533))
- **elements:** Firefox and WebKit release failures in ki-toaster, ki-toast, ki-checkbox-group and the landing ([#538](https://github.com/kimen-dev/kimen/pull/538))
- **gates:** comment-proof traceability and biome-exempt generated artifacts ([3c5da1e9](https://github.com/kimen-dev/kimen/commit/3c5da1e9))
- **gates:** biome respects .gitignore and tool-owned nx.json ([a49ae951](https://github.com/kimen-dev/kimen/commit/a49ae951))
- **gates:** pnpm 11 private store and cross-device docs builds ([#179](https://github.com/kimen-dev/kimen/pull/179))
- **gates:** build every project before the dependency gate's lint ([#196](https://github.com/kimen-dev/kimen/pull/196))
- **gates:** designate a cross-device TMPDIR for gate runs on macOS ([#327](https://github.com/kimen-dev/kimen/pull/327))
- **gates:** stop scenario-families reading present IDs as missing ([#537](https://github.com/kimen-dev/kimen/pull/537))
- **ki-button:** show the disabled state of a quaternary button ([#293](https://github.com/kimen-dev/kimen/pull/293))
- **ki-select:** open the list in the top layer so clipping ancestors cannot cut it ([#277](https://github.com/kimen-dev/kimen/pull/277))
- **ki-tooltip:** open the bubble in the top layer so clipping ancestors cannot cut it ([#286](https://github.com/kimen-dev/kimen/pull/286))
- **ki-tooltip:** open the bubble next to its trigger under a transformed ancestor in Firefox ([#328](https://github.com/kimen-dev/kimen/pull/328))
- **mutation:** derive generated exclusions from the sync contract ([#244](https://github.com/kimen-dev/kimen/pull/244))
- **mutation:** run the component behaviour contracts in the weekly elements mutation ([#254](https://github.com/kimen-dev/kimen/pull/254))
- **release:** repair packaging, the consumer contract, licences and the provenance allowlist ([#307](https://github.com/kimen-dev/kimen/pull/307))
- **renovate:** name the dev group's branch so docs can deploy it, and run the validator on Node 24 ([#335](https://github.com/kimen-dev/kimen/pull/335))
- **review:** use dedicated Check Run App ([#35](https://github.com/kimen-dev/kimen/pull/35))
- **sandbox:** loops mount a dedicated local clone, not a worktree ([bb833902](https://github.com/kimen-dev/kimen/commit/bb833902))
- **sandbox:** invoke loop-entry via explicit interpreter; device-auth login ([ca30727e](https://github.com/kimen-dev/kimen/commit/ca30727e))
- **sandbox:** COPY --chmod=755 for scripts the node user must read ([1f05bb0d](https://github.com/kimen-dev/kimen/commit/1f05bb0d))
- **sandbox:** bake pnpm into the image via corepack at build time ([8072ce90](https://github.com/kimen-dev/kimen/commit/8072ce90))
- **sandbox:** local git identity for loop commits ([8275c36c](https://github.com/kimen-dev/kimen/commit/8275c36c))
- **sandbox:** IPv4-first DNS, Playwright prss CDN host, IPv6 default-deny ([23d2e49c](https://github.com/kimen-dev/kimen/commit/23d2e49c))
- **sandbox:** format before verdict and always-fetchable loop snapshots ([5e3c5eb7](https://github.com/kimen-dev/kimen/commit/5e3c5eb7))
- **sandbox:** create loop lock directories with mkdir(2), not /bin/mkdir ([#273](https://github.com/kimen-dev/kimen/pull/273))
- **security:** supply-chain hardening flagged by the semgrep gate; trufflehog flag ([848c0c45](https://github.com/kimen-dev/kimen/commit/848c0c45))
- **security:** minimumReleaseAge on every renovate packageRules entry ([cd25bb08](https://github.com/kimen-dev/kimen/commit/cd25bb08))
- **security:** make the OSV scan green again: lock Semgrep 1.185.0, ignore its unreachable advisories ([#331](https://github.com/kimen-dev/kimen/pull/331))
- **site:** align site with approved design ([#128](https://github.com/kimen-dev/kimen/pull/128))
- **site:** match hero reference details ([#130](https://github.com/kimen-dev/kimen/pull/130))
- **site:** bound the vendored font staleness window to seven days ([#138](https://github.com/kimen-dev/kimen/pull/138))
- **site:** hold production analytics behind a repository variable ([#180](https://github.com/kimen-dev/kimen/pull/180))
- **site:** name the brand link with its visible text ([#233](https://github.com/kimen-dev/kimen/pull/233))
- **site:** make the privacy page true and stop soft 404s ([#526](https://github.com/kimen-dev/kimen/pull/526))
- **site:** keep docs navigation below 1440 px and fix the hero spine and dock ([#528](https://github.com/kimen-dev/kimen/pull/528))
- **site:** live-review fixes for kimen.dev , P2 and P3 ([#520](https://github.com/kimen-dev/kimen/pull/520), [#529](https://github.com/kimen-dev/kimen/pull/529))
- **tests:** close the pid-file truncation race behind the S4 flake ([#139](https://github.com/kimen-dev/kimen/pull/139), [#106](https://github.com/kimen-dev/kimen/issues/106))
- **tokens:** remove unbuilt css/mars export ([fc8b5e88](https://github.com/kimen-dev/kimen/commit/fc8b5e88))
- **tokens:** strict-index guards in theming spec and true-primary material3 brand.600 ([72b87971](https://github.com/kimen-dev/kimen/commit/72b87971))
- **tokens:** resolve size-limit via its own devDependency ([6329bd22](https://github.com/kimen-dev/kimen/commit/6329bd22))
- **tokens:** address clean-context review round 1 ([7d7c99cd](https://github.com/kimen-dev/kimen/commit/7d7c99cd))
- **tokens:** sync generated dark scheme selectors ([33bffd05](https://github.com/kimen-dev/kimen/commit/33bffd05))
- **tokens:** close the prefers-color-scheme media block in generated dark CSS ([#3](https://github.com/kimen-dev/kimen/pull/3))
- **tokens:** the control-boundary role — a control that can be empty gets an edge you can see ([#64](https://github.com/kimen-dev/kimen/pull/64))
- **tokens:** the overlay sweep built its own pattern out of data it reads ([#72](https://github.com/kimen-dev/kimen/pull/72))
- ⚠️  **tokens:** let the host scheme win and give material3 dark its tones ([#262](https://github.com/kimen-dev/kimen/pull/262))
- **tooltip:** reserve the offset gap in the flip decision ([#28](https://github.com/kimen-dev/kimen/pull/28))
- **tooltip:** preserve consumer-authored trigger aria-description ([#30](https://github.com/kimen-dev/kimen/pull/30))
- **wrappers:** track the new Angular boolean-attribute output ([#234](https://github.com/kimen-dev/kimen/pull/234))
