---
'@kimen/elements': minor
'@kimen/react-native': patch
---

- Date Picker and Calendar resolve fallback week starts from Unicode CLDR data, including locale overrides and inferred regions.
- Slider uses the control outline tokens to distinguish the inactive rail in light and dark themes.
- Number Input ships a smaller localized decimal parser.
- The sidebar demo includes its visible account initials in the accessible name.
- Input respects owned blocking fields for Enter submission without a submit button.
- Select dismisses its list before the surrounding overlay and honors Escape canceled by the host.
