---
'@kimen/elements': minor
'@kimen/react-native': minor
---

- Date Picker and Calendar resolve fallback week starts from Unicode CLDR data, including locale overrides and inferred regions.
- On the web, calendars follow the engine's week convention while subdivision data loads, retry a failed subdivision load through a second module on the next interaction, and preserve the focused date or action when the week redraws. If both subdivision URLs fail, the fallback stays until reload.
- Calendar retries deferred subdivision data from any keyboard or pointer action inside the grid, including entering an event's actions with F2.
- Calendar applies subdivision week updates after an in-progress event activation ends.
- Server-rendered Calendar includes events on the first day of a subdivision's week.
- Date Picker follows the same grid activation rule and commits the date that was pressed.
- Native apps can opt in to exact Calendar and Date Picker subdivision validation through `@kimen/react-native/locale-subdivisions`.
- Slider uses the control outline tokens to distinguish the inactive rail in light and dark themes.
- Number Input ships a smaller localized decimal parser.
- The sidebar demo includes its visible account initials in the accessible name.
- Single-line fields share Enter submission behavior, including the default submitter and the count of owned blocking fields. Combobox keeps the edited query while results are pending and waits for a new Enter.
- Combobox resolves typed Enter against the displayed results, with an exact label taking precedence over a value match.
- Enter-driven component actions ignore repeats from a single held press.
- Prompt Input preserves native newline repetition in both submit modes.
- Wizard advances from field Enter through its own step action.
- Form submission and reset work when fields share names with native form methods.
- Select dismisses its list before the surrounding overlay and honors Escape canceled by the host.
