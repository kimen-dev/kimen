---
'@kimen/elements': patch
'@kimen/react': patch
---

- Select keeps its top-layer list aligned on browsers without CSS anchor positioning.
- Managed Select lists fit the viewport even when the trigger scrolls away, and wrap long option labels.
- Option language and direction carry through to popup rows and the selected label.
- Select reconciles pending values, option labels, and row identity with the same model on web and native.
- Select resolves writes against the current options and leaves the selected row and scroll position alone when the value already matches. React reconciles controlled values after child updates. Releasing a Select value preserves its reset declaration and cancels any pending request. Removing an ordinary prop restores its default.
- Native Select remembers the controlled value through option refreshes. Web Select commits the value, closes the list, and restores trigger focus before notifying listeners. Value writes and resets requested during the commit apply after both events.
- Select honors an explicit empty value from a property write, React, or a late HTML attribute, including during lazy loading and when options arrive later.
- Managed overlays preserve their gap when a border change resizes the popup.
- Tour brings a target back into view when consecutive steps share it.
