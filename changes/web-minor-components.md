---
'@kimen/elements': minor
'@kimen/react-native': minor
---

- Date Picker and Calendar resolve fallback week starts from Unicode CLDR data, including locale overrides and inferred regions.
- On the web, calendar navigation follows the visible week while subdivision data loads and preserves the focused date when the week redraws.
- Native apps can opt in to exact Calendar and Date Picker subdivision validation through `@kimen/react-native/locale-subdivisions`.
- Slider uses the control outline tokens to distinguish the inactive rail in light and dark themes.
- Number Input ships a smaller localized decimal parser.
- The sidebar demo includes its visible account initials in the accessible name.
- Input respects owned blocking fields for Enter submission without a submit button.
- Select dismisses its list before the surrounding overlay and honors Escape canceled by the host.
