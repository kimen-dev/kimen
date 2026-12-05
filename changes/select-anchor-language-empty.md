---
'@kimen/elements': patch
'@kimen/react': patch
---

- Select keeps its top-layer list aligned on browsers without CSS anchor positioning.
- Managed Select lists fit the viewport and wrap long option labels.
- Option language and direction carry through to popup rows and the selected label.
- Select reconciles pending values, option labels, and row identity with the same model on web and native.
- Select resolves writes against the current options and preserves the selected row when its value matches the write. React restores controlled form values that differ from the live control.
- Native Select remembers the controlled value through option refreshes. Web Select publishes the clicked option before restoring focus.
- Select honors an explicit empty value from a property write, React, or a late HTML attribute, including during lazy loading and when options arrive later.
- Managed overlays preserve their gap when a border change resizes the popup.
- Tour brings a target back into view when consecutive steps share it.
