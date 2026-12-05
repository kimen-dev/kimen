---
'@kimen/elements': patch
'@kimen/react': patch
'@kimen/react-native': patch
---

- Select keeps its top-layer list aligned on browsers without CSS anchor positioning.
- Managed Select lists fit the viewport even when the trigger scrolls away, and wrap long option labels.
- Option language and direction carry through to popup rows and the selected label.
- Select reconciles pending values, option labels, and row identity with the same model on web and native.
- Select keeps stable option identities and reveals a highlight displaced by an option insertion, including a partially visible row. Equal writes and language or direction changes preserve the scroll position.
- React reconciles user-editable state after child updates. Releasing control cancels earlier pending requests and preserves the live value and reset declaration. A single request sequence preserves later explicit writes through reset, custom element registration, and lazy initialization. Removing ordinary configuration restores its default.
- Native Select remembers the controlled value through option refreshes. Its generated guidance explains how the parent can accept a choice or release control. Web Select commits the value, closes the list, and restores trigger focus before notifying listeners. The latest value write or reset requested during the commit applies after both events.
- Select honors an explicit empty value from a property write, React, or a late HTML attribute, including during lazy loading and when options arrive later.
- A reset withdraws the declarative error present when reset was requested and preserves errors set by `setCustomValidity()`. A newer value write can still supply the selection. Reset before render preserves an existing empty-valued option, including a forwarded option. The site’s lazy Select reports custom validity synchronously.
- Managed overlays preserve their gap when a border change resizes the popup.
- Tour brings a target back into view when consecutive steps share it.
